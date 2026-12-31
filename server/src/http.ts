import { createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import type { IncomingHttpHeaders } from "node:http";
import express, { type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { isBankKey, receiveBankNotification } from "./bank.ts";
import { getProduct, publicCatalog } from "./catalog.ts";
import { config } from "./config.ts";
import { db, nowIso } from "./db.ts";
import { toStatus } from "./donix.ts";
import { gameBySlug } from "./games.ts";
import { log } from "./log.ts";
import { adminRouter } from "./admin-http.ts";
import { checkReviewAccess, createReview, publicReviews } from "./reviews.ts";
import { applyDonixStatus, attachReceipt, cancelByCustomer, checkPromo, createOrder, getOrder, markPaid, publicOrder, RECEIPT_MIME, type ReceiptExt, UserError, validateMessage, validatePlayer } from "./orders.ts";
import { resolveReceiptLink } from "./receipt-links.ts";

const hits = new Map<string, { count: number; reset: number }>();
function rateLimit(name: string, max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${name}:${req.ip}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, { count: 1, reset: now + windowMs });
    else if (++h.count > max) return res.status(429).json({ error: "Слишком много запросов. Подожди минуту." });
    next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
}, 60_000).unref();

const wrap = (fn: (req: Request, res: Response) => Promise<unknown> | unknown) => (req: Request, res: Response, next: NextFunction) =>
  Promise.resolve(fn(req, res)).catch(next);

const headerStr = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v) || undefined;

function verifySignature(raw: Buffer, headers: IncomingHttpHeaders): boolean {
  const secret = config.donix.webhookSecret;
  if (!secret) return false;
  const sigs = Object.entries(headers)
    .filter(([k]) => k.includes("signature"))
    .map(([, v]) => headerStr(v) ?? "");
  const bare = secret.replace(/^whsec_/, "");
  const keys = [Buffer.from(secret), Buffer.from(bare), Buffer.from(`whsec_${bare}`), Buffer.from(bare, "base64")];
  if (/^[0-9a-f]+$/i.test(bare) && bare.length % 2 === 0) keys.push(Buffer.from(bare, "hex"));
  for (const sig of sigs) {
    const tokens = sig.match(/[A-Za-z0-9+/_-]{40,}={0,2}/g) ?? [];
    const ts = sig.match(/\bt=(\d+)/)?.[1] ?? headerStr(headers["webhook-timestamp"]) ?? headerStr(headers["x-donix-timestamp"]) ?? headerStr(headers["x-timestamp"]);
    const id = headerStr(headers["webhook-id"]);
    const payloads = [raw];
    if (ts) payloads.push(Buffer.concat([Buffer.from(`${ts}.`), raw]));
    if (ts && id) payloads.push(Buffer.concat([Buffer.from(`${id}.${ts}.`), raw]));
    for (const key of keys)
      for (const payload of payloads) {
        const mac = createHmac("sha256", key).update(payload).digest();
        const expected = [mac.toString("hex"), mac.toString("base64"), mac.toString("base64url")].map((e) => Buffer.from(e));
        for (const t of tokens) {
          const got = Buffer.from(t);
          if (expected.some((e) => e.length === got.length && timingSafeEqual(e, got))) return true;
        }
      }
  }
  return false;
}

export function handleDonixWebhook(body: unknown): void {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.order_id || b.external_id) {
    const key = `${b.order_id ?? b.external_id}:${b.status ?? ""}`;
    const fresh = db.prepare("INSERT OR IGNORE INTO webhook_events (key, received_at) VALUES (?, ?)").run(key, nowIso()).changes > 0;
    if (!fresh) return;
  }
  applyDonixStatus({
    externalId: typeof b.external_id === "string" ? b.external_id : undefined,
    donixOrderId: typeof b.order_id === "string" ? b.order_id : undefined,
    status: toStatus(b.status),
    priceUsd: b.price !== undefined && Number.isFinite(Number(b.price)) ? Number(b.price) : undefined,
  });
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  app.post("/api/webhooks/donix", express.raw({ type: "*/*", limit: "100kb" }), (req, res) => {
    const raw = req.body as Buffer;
    if (!verifySignature(raw, req.headers)) {
      log.warn("Donix webhook: bad signature — ignored", { headers: Object.keys(req.headers).join(", ") });
      return res.status(401).json({ error: "bad signature" });
    }
    try {
      handleDonixWebhook(JSON.parse(raw.toString("utf8")));
    } catch (e) {
      log.error("Donix webhook: bad body", (e as Error).message);
      return res.status(400).json({ error: "bad body" });
    }
    res.json({ ok: true });
  });

  app.post("/api/bank/:key", rateLimit("bank", 60, 60_000), express.raw({ type: () => true, limit: "10kb" }), (req, res) => {
    if (!isBankKey(req.params.key)) return res.status(404).json({ error: "Not found" });
    if (Buffer.isBuffer(req.body)) receiveBankNotification(req.body.toString("utf8"));
    res.json({ ok: true });
  });

  app.post(
    "/api/orders/:id/receipt",
    rateLimit("receipt", 10, 10 * 60_000),
    express.raw({ type: ["image/jpeg", "image/png", "image/webp", "application/pdf"], limit: "6mb" }),
    (req, res) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new UserError("Прикрепи скриншот (JPG/PNG) или PDF чека");
      res.json(publicOrder(attachReceipt(req.params.id.toUpperCase(), req.body)));
    },
  );

  app.use(express.json({ limit: "20kb" }));

  app.use("/api/admin", adminRouter());

  app.get("/api/health", (_req, res) => res.json({ ok: true, donixMode: config.donix.mock ? "test" : "live" }));

  app.get("/api/tg-file/:token/:name", (req, res) => {
    const file = resolveReceiptLink(req.params.token);
    if (!file || !existsSync(file)) return res.status(404).end();
    res.type(RECEIPT_MIME[file.split(".").pop() as ReceiptExt] ?? "application/octet-stream");
    res.set("X-Content-Type-Options", "nosniff");
    createReadStream(file).pipe(res);
  });

  app.get("/api/catalog", (_req, res) => res.json(publicCatalog()));

  // Популярность товаров: сколько раз каждый товар купили (выполненные заказы). Кэш на минуту.
  let popular: { at: number; data: Record<string, number> } | null = null;
  app.get("/api/popular", (_req, res) => {
    if (!popular || Date.now() - popular.at > 60_000) {
      const rows = db.prepare("SELECT sku, COUNT(*) AS n FROM orders WHERE status = 'completed' GROUP BY sku").all() as { sku: string; n: number }[];
      popular = { at: Date.now(), data: Object.fromEntries(rows.map((r) => [r.sku, Number(r.n)])) };
    }
    res.json(popular.data);
  });

  const validateBody = z.object({ game: z.string(), sku: z.string(), fields: z.record(z.string(), z.string().max(64)) });
  app.post(
    "/api/validate",
    rateLimit("validate", 30, 60_000),
    wrap(async (req, res) => {
      const body = validateBody.parse(req.body);
      const game = gameBySlug(body.game);
      const product = getProduct(body.sku);
      if (!game || !product || product.game !== game.slug) throw new UserError("Товар не найден");
      if (game.fields.some((key) => !String(body.fields[key] ?? "").trim())) throw new UserError("Заполни данные игрока");
      const r = await validatePlayer(game, product.sku, body.fields);
      res.json(r.ok ? { ok: true, nickname: r.nickname ?? null } : { ok: false, error: validateMessage(r.error) });
    }),
  );

  app.post("/api/promo/check", rateLimit("promo", 15, 60_000), (req, res) => {
    const code = z.object({ code: z.string().max(40) }).parse(req.body).code;
    const p = checkPromo(code);
    res.json(p ? { ok: true, discountPercent: p.percent } : { ok: false, error: "Промокод не найден или уже использован." });
  });

  const createBody = z.object({
    game: z.string(),
    sku: z.string(),
    fields: z.record(z.string(), z.string().max(64)),
    telegram: z.string().max(40).optional(),
    displayCurrency: z.string().max(5),
    promoCode: z.string().max(40).optional(),
    quantity: z.number().int().positive().max(1_000_000).optional(),
  });
  app.post(
    "/api/orders",
    rateLimit("orders", 8, 10 * 60_000),
    wrap(async (req, res) => res.status(201).json(publicOrder(await createOrder(createBody.parse(req.body))))),
  );

  app.get("/api/orders/:id", (req, res) => {
    const o = getOrder(req.params.id.toUpperCase());
    if (!o) return res.status(404).json({ error: "Заказ не найден" });
    res.json(publicOrder(o));
  });

  app.post("/api/orders/:id/paid", rateLimit("paid", 20, 60_000), (req, res) => {
    // имя отправителя больше не спрашиваем; старые версии сайта ещё могут прислать
    const body = z.object({ senderName: z.string().max(60).optional(), method: z.string().max(20) }).parse(req.body);
    res.json(publicOrder(markPaid(req.params.id.toUpperCase(), body.senderName ?? "", body.method)));
  });

  app.post("/api/orders/:id/cancel", (req, res) => {
    const o = cancelByCustomer(req.params.id.toUpperCase()) ?? getOrder(req.params.id.toUpperCase());
    if (!o) return res.status(404).json({ error: "Заказ не найден" });
    res.json(publicOrder(o));
  });

  // Отзывы: читать может любой, оставить — только покупатель с выполненным заказом
  app.get("/api/reviews", (_req, res) => res.json(publicReviews()));

  const reviewAuth = z.object({ orderIds: z.array(z.string().max(20)).max(50) });
  app.post("/api/reviews/check", rateLimit("review-check", 20, 10 * 60_000), (req, res) => {
    const b = reviewAuth.parse(req.body);
    res.json(checkReviewAccess(b.orderIds));
  });

  const reviewBody = z.object({ orderId: z.string().max(20), name: z.string().max(60), rating: z.number().int(), text: z.string().max(2000) });
  app.post("/api/reviews", rateLimit("review", 10, 10 * 60_000), (req, res) => {
    const review = createReview(reviewBody.parse(req.body));
    log.info(`review #${review.id} added: ${review.rating}★ ${review.game}`);
    res.status(201).json(review);
  });

  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof UserError) return res.status(err.status).json({ error: err.message });
    if (err instanceof z.ZodError || (err as { type?: string })?.type === "entity.parse.failed")
      return res.status(400).json({ error: "Неверные данные запроса" });
    if ((err as { type?: string })?.type === "entity.too.large") return res.status(413).json({ error: "Файл слишком большой (максимум 6 МБ)" });
    log.error("request failed", err);
    res.status(500).json({ error: "Что-то пошло не так. Попробуй ещё раз или напиши в поддержку." });
  });

  return app;
}
