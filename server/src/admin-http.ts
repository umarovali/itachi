import { createReadStream, existsSync } from "node:fs";
import express, { type NextFunction, type Request, type Response, type Router } from "express";
import type { Admin } from "./admins.ts";
import { analytics } from "./analytics.ts";
import { destroySession, pollLogin, SESSION_COOKIE, SESSION_DAYS, sessionAdmin, startLogin } from "./auth.ts";
import { getBotUsername } from "./bot.ts";
import { adminProducts, getMarkupPercent, setMarkupPercent, setPriceOverride, setSale } from "./catalog.ts";
import { config } from "./config.ts";
import { db } from "./db.ts";
import { donix } from "./donix.ts";
import { log } from "./log.ts";
import {
  adminOrder,
  confirmPayment,
  getOrder,
  markCustomerRefunded,
  RECEIPT_MIME,
  receiptFile,
  rejectPayment,
  sendToDonix,
  UserError,
  type OrderStatus,
  type ReceiptExt,
} from "./orders.ts";
import { deletePromo, getPromo, listPromos, savePromo, setPromoActive } from "./promos.ts";
import { getRates } from "./rates.ts";
import { deleteReview, listReviews, setReviewHidden } from "./reviews.ts";

declare module "express-serve-static-core" {
  interface Request {
    admin?: Admin;
  }
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

const secureCookies = config.publicSiteUrl.startsWith("https://");
const cookieBase = { httpOnly: true, sameSite: "strict" as const, secure: secureCookies, path: "/api/admin" };

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const admin = sessionAdmin(readCookie(req, SESSION_COOKIE));
  if (!admin) return res.status(401).json({ error: "Нужно войти" });
  req.admin = admin;
  next();
}

function requireJson(req: Request, res: Response, next: NextFunction) {
  if (req.method !== "GET" && !req.is("application/json")) return res.status(415).json({ error: "JSON only" });
  next();
}

const wrap = (fn: (req: Request, res: Response) => Promise<unknown> | unknown) => (req: Request, res: Response, next: NextFunction) =>
  Promise.resolve(fn(req, res)).catch(next);

const ALL_STATUSES: OrderStatus[] = [
  "awaiting_payment", "payment_check", "confirmed", "sending", "processing",
  "completed", "failed", "refunded", "customer_refunded", "rejected", "expired",
];

export function adminRouter(): Router {
  const r = express.Router();
  r.use(requireJson);

  const loginHits = new Map<string, number[]>();
  r.post("/auth/start", (req, res) => {
    const botUsername = getBotUsername();
    if (!botUsername) return res.status(503).json({ error: "Telegram-бот не запущен — вход невозможен" });
    const now = Date.now();
    const hits = (loginHits.get(req.ip ?? "") ?? []).filter((t) => now - t < 60_000);
    if (hits.length >= 10) return res.status(429).json({ error: "Слишком много попыток, подожди минуту" });
    loginHits.set(req.ip ?? "", [...hits, now]);
    const login = startLogin(req.ip ?? "?", req.get("user-agent") ?? "");
    res.json({ requestId: login.requestId, botUrl: `https://t.me/${botUsername}?start=login_${login.code}`, expiresInSec: 300 });
  });

  r.post("/auth/poll", (req, res) => {
    const requestId = String(req.body?.requestId ?? "");
    const result = pollLogin(requestId, req.get("user-agent") ?? "");
    if (result.status === "approved") {
      res.cookie(SESSION_COOKIE, result.sessionToken, { ...cookieBase, maxAge: SESSION_DAYS * 86_400_000 });
      return res.json({ status: "approved" });
    }
    res.json({ status: result.status });
  });

  r.post("/auth/logout", (req, res) => {
    destroySession(readCookie(req, SESSION_COOKIE));
    res.clearCookie(SESSION_COOKIE, cookieBase);
    res.json({ ok: true });
  });

  r.use(requireAdmin);

  r.get("/auth/me", (req, res) => {
    const a = req.admin!;
    res.json({ tgId: a.tg_id, name: a.name, role: a.role });
  });

  r.get(
    "/summary",
    wrap(async (_req, res) => {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const today = db
        .prepare("SELECT COUNT(*) AS n, COALESCE(SUM(amount),0) AS revenue, COALESCE(SUM(cost_usd),0) AS cost FROM orders WHERE status = 'completed' AND finished_at >= ?")
        .get(start.toISOString()) as { n: number; revenue: number; cost: number };
      const counts = Object.fromEntries(
        (db.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status").all() as { status: string; n: number }[]).map((r) => [r.status, r.n]),
      );
      const rates = getRates();
      const balance = await donix.balance().catch(() => null);
      res.json({
        donixMode: config.donix.mock ? "test" : "live",
        balance,
        markupPercent: getMarkupPercent(),
        rates,
        today: { orders: today.n, revenue: today.revenue, costUsd: today.cost, profit: Math.round(today.revenue - today.cost * rates.KGS) },
        counts,
      });
    }),
  );

  r.get("/analytics", (req, res) => {
    const iso = (v: unknown) => {
      if (typeof v !== "string" || !v) return null;
      const t = Date.parse(v);
      if (!Number.isFinite(t)) throw new UserError("Неверная дата");
      return new Date(t).toISOString();
    };
    const from = iso(req.query.from);
    const to = iso(req.query.to);
    if (from && to && from >= to) throw new UserError("Начало периода должно быть раньше конца");
    const tz = Number(req.query.tz ?? 0);
    const tzMinutes = Number.isFinite(tz) && Math.abs(tz) <= 14 * 60 ? Math.trunc(tz) : 0;
    res.json(analytics({ from, to, tzMinutes }));
  });

  r.post("/markup", (req, res) => {
    const v = Number(String(req.body?.percent ?? "").replace(",", "."));
    if (!Number.isFinite(v) || v < 0 || v > 300) throw new UserError("Наценка должна быть от 0 до 300%");
    const percent = Math.round(v * 100) / 100;
    setMarkupPercent(percent);
    log.info(`markup → ${percent}% by admin ${req.admin!.tg_id} (web)`);
    res.json({ markupPercent: percent });
  });

  r.get("/products", (_req, res) => res.json({ markupPercent: getMarkupPercent(), kgsPerUsd: getRates().KGS, products: adminProducts() }));

  r.post("/products/:sku/price", (req, res) => {
    const p = setPriceOverride(req.params.sku, req.body?.priceKgs);
    log.info(`price ${p.sku} → ${p.priceOverrideKgs ?? "auto"} by admin ${req.admin!.tg_id} (web)`);
    res.json(p);
  });

  r.post("/products/:sku/sale", (req, res) => {
    const p = setSale(req.params.sku, req.body?.salePriceKgs, req.body?.saleUntil);
    log.info(`sale ${p.sku} → ${p.salePriceKgs ?? "off"}${p.saleUntil ? ` until ${p.saleUntil}` : ""} by admin ${req.admin!.tg_id} (web)`);
    res.json(p);
  });

  r.get("/promos", (_req, res) => res.json(listPromos()));

  r.post("/promos", (req, res) => {
    const b = req.body ?? {};
    const maxUses = b.maxUses === null || b.maxUses === undefined || b.maxUses === "" ? null : Number(b.maxUses);
    const p = savePromo({ code: String(b.code ?? ""), percent: Number(String(b.percent ?? "").replace(",", ".")), maxUses });
    log.info(`promo ${p.code} saved (−${p.percent}%) by admin ${req.admin!.tg_id} (web)`);
    res.json(p);
  });

  r.post("/promos/:code/active", (req, res) => {
    if (!setPromoActive(req.params.code, Boolean(req.body?.active))) throw new UserError("Промокод не найден", 404);
    res.json(getPromo(req.params.code));
  });

  r.post("/promos/:code/delete", (req, res) => {
    if (!deletePromo(req.params.code)) throw new UserError("Промокод не найден", 404);
    log.info(`promo ${req.params.code} deleted by admin ${req.admin!.tg_id} (web)`);
    res.json({ ok: true });
  });

  r.get("/reviews", (_req, res) => res.json(listReviews()));

  r.post("/reviews/:id/hidden", (req, res) => {
    const review = setReviewHidden(Number(req.params.id), Boolean(req.body?.hidden));
    log.info(`review #${review.id} ${review.hidden ? "hidden" : "shown"} by admin ${req.admin!.tg_id} (web)`);
    res.json(review);
  });

  r.post("/reviews/:id/delete", (req, res) => {
    deleteReview(Number(req.params.id));
    log.info(`review #${req.params.id} deleted by admin ${req.admin!.tg_id} (web)`);
    res.json({ ok: true });
  });

  r.get("/orders", (req, res) => {
    const status = String(req.query.status ?? "");
    const q = String(req.query.q ?? "").trim().toUpperCase();
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (status === "attention") where.push("status IN ('payment_check','confirmed','failed','refunded')");
    else if (ALL_STATUSES.includes(status as OrderStatus)) {
      where.push("status = ?");
      params.push(status);
    }
    if (q) {
      where.push("(id LIKE ? OR fields LIKE ? OR telegram LIKE ? OR CAST(amount AS TEXT) = ?)");
      params.push(`%${q}%`, `%${q}%`, `%${q.toLowerCase()}%`, q);
    }
    const rows = db
      .prepare(`SELECT id FROM orders ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT 200`)
      .all(...params) as { id: string }[];
    res.json(rows.map((r) => adminOrder(getOrder(r.id)!)));
  });

  r.get("/orders/:id", (req, res) => {
    const o = getOrder(req.params.id);
    if (!o) return res.status(404).json({ error: "Заказ не найден" });
    res.json(adminOrder(o));
  });

  r.get("/orders/:id/receipt", (req, res) => {
    const o = getOrder(req.params.id);
    const file = o ? receiptFile(o) : null;
    if (!file || !existsSync(file)) return res.status(404).json({ error: "Чека нет" });
    const ext = file.split(".").pop() as ReceiptExt;
    res.type(RECEIPT_MIME[ext] ?? "image/jpeg");
    if (ext === "pdf") res.set("Content-Disposition", `inline; filename="receipt-${o!.id}.pdf"`);
    res.set("Cache-Control", "private, max-age=3600");
    res.set("X-Content-Type-Options", "nosniff");
    createReadStream(file).pipe(res);
  });

  const action = (name: string, fn: (id: string) => unknown) =>
    r.post(
      `/orders/:id/${name}`,
      wrap(async (req, res) => {
        if (!getOrder(req.params.id)) throw new UserError("Заказ не найден", 404);
        log.info(`order ${req.params.id}: ${name} by admin ${req.admin!.tg_id} (web)`);
        await fn(req.params.id);
        res.json(adminOrder(getOrder(req.params.id)!));
      }),
    );
  action("confirm", confirmPayment);
  action("reject", rejectPayment);
  action("retry", sendToDonix);
  action("refund", markCustomerRefunded);

  return r;
}
