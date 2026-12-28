import { config } from "./config.ts";
import { db, getSetting, nowIso, setSetting, tx } from "./db.ts";
import { donix } from "./donix.ts";
import { gameForSku, HIDDEN_GAMES, UNIT_MAX_CAP, UNSUPPORTED_SKUS } from "./games.ts";
import { log } from "./log.ts";
import { UserError } from "./orders.ts";
import { getRates } from "./rates.ts";

export interface ProductRow {
  sku: string;
  game: string;
  name: string;
  type: string;
  usd: number;
  price_override_kgs: number | null;
  sale_price_kgs: number | null;
  sale_until: string | null;
  unit_min: number | null;
  unit_max: number | null;
  active: number;
  sort: number;
}

export function getMarkupPercent(): number {
  const v = Number(getSetting("markup_percent"));
  return Number.isFinite(v) && getSetting("markup_percent") !== undefined ? v : config.defaultMarkupPercent;
}

export function setMarkupPercent(percent: number): void {
  setSetting("markup_percent", String(percent));
}

export function priceKgs(
  p: Pick<ProductRow, "usd" | "price_override_kgs">,
  ctx: { markup: number; kgs: number } = { markup: getMarkupPercent(), kgs: getRates().KGS },
): number {
  if (p.price_override_kgs) return p.price_override_kgs;
  return autoPriceKgs(p.usd, ctx);
}

export function autoPriceKgs(usd: number, ctx: { markup: number; kgs: number } = { markup: getMarkupPercent(), kgs: getRates().KGS }): number {
  return Math.ceil(usd * (1 + ctx.markup / 100) * ctx.kgs);
}

export function salePriceKgs(p: Pick<ProductRow, "sale_price_kgs" | "sale_until">, regular: number, now = Date.now()): number | null {
  if (!p.sale_price_kgs || p.sale_price_kgs >= regular) return null;
  if (p.sale_until && new Date(p.sale_until).getTime() <= now) return null;
  return p.sale_price_kgs;
}

export function currentPriceKgs(p: ProductRow): number {
  const regular = priceKgs(p);
  return salePriceKgs(p, regular) ?? regular;
}

export const isUnitProduct = (p: Pick<ProductRow, "unit_min" | "unit_max">) => p.unit_min !== null && p.unit_max !== null;

export function unitPriceKgs(usd: number, ctx: { markup: number; kgs: number } = { markup: getMarkupPercent(), kgs: getRates().KGS }): number {
  return usd * (1 + ctx.markup / 100) * ctx.kgs;
}

export const quantityPriceKgs = (unitKgs: number, quantity: number) => Math.max(1, Math.ceil(unitKgs * quantity - 1e-9));

export function unitPricing(p: ProductRow, ctx: { markup: number; kgs: number } = { markup: getMarkupPercent(), kgs: getRates().KGS }, now = Date.now()) {
  const min = p.unit_min!;
  const auto = unitPriceKgs(p.usd, ctx);
  const regularUnit = p.price_override_kgs ? p.price_override_kgs / min : auto;
  const regularMin = quantityPriceKgs(regularUnit, min);
  const sale = salePriceKgs(p, regularMin, now);
  return { auto, autoMin: quantityPriceKgs(auto, min), regularUnit, regularMin, sale, unit: sale !== null ? sale / min : regularUnit };
}

export const regularPriceKgs = (p: ProductRow) => (isUnitProduct(p) ? unitPricing(p).regularMin : priceKgs(p));

function guessType(game: string, name: string): string {
  const n = name.toLowerCase();
  if (game === "steam") return "wallet";
  if (game === "telegram") return /stars/.test(n) ? "stars" : "premium";
  if (game === "pubg" && /wow/.test(n)) return "wow";
  if (/(weekly|monthly|pass|pack|prime|premium|bundle|membership|card|набор|welkin|подписк|voucher|ваучер)/.test(n)) return "voucher";
  if (game === "pubg") return "uc";
  if (game === "roblox") return "robux";
  if (game === "genshin-impact") return "crystal";
  if (game === "standoff-2") return /^\d+ dice/.test(n) ? "dice" : "gold";
  if (game === "honkai-star-rail") return "shard";
  if (game === "zenless-zone-zero") return "monochrome";
  if (game === "where-winds-meet") return "beads";
  if (game === "whiteout-survival") return "frost";
  if (game === "super-sus") return "goldstar";
  if (game === "grandmobile") return "gc";
  if (game === "watcher-of-realms") return "wgold";
  if (game === "zepeto") return /zem/.test(n) ? "zems" : "coins";
  if (game === "oxide-survival-island") return /bp coins/.test(n) ? "bp" : "coins";
  if (game === "love-and-deepspace") return /crystal/.test(n) ? "crystal" : "diamond";
  return "diamond";
}

const STARS_QUOTE = 10_000;

export async function syncProducts(): Promise<{ total: number; added: number; disabled: number }> {
  const remote = (await donix.products()).filter((p) => p.orderable !== false && !UNSUPPORTED_SKUS.has(p.sku));
  for (const p of remote) {
    if (!p.unit || !donix.telegramStarsUsd) continue;
    try {
      p.usd = (await donix.telegramStarsUsd(STARS_QUOTE)) / STARS_QUOTE;
    } catch (e) {
      log.warn(`stars quote failed, using list price ${p.usd}`, (e as Error).message);
    }
  }
  const now = nowIso();
  return tx(() => {
    const existing = new Set((db.prepare("SELECT sku FROM products").all() as { sku: string }[]).map((r) => r.sku));
    const seen = new Set<string>();
    const needsServer = new Set<string>();
    let added = 0;
    const upsert = db.prepare(`
      INSERT INTO products (sku, game, name, type, usd, unit_min, unit_max, active, sort, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT(sku) DO UPDATE SET game = excluded.game, name = excluded.name, type = excluded.type, usd = excluded.usd,
        unit_min = excluded.unit_min, unit_max = excluded.unit_max, active = 1, sort = excluded.sort, updated_at = excluded.updated_at`);
    remote.forEach((p, i) => {
      const game = gameForSku(p.sku, p.game);
      if (!game || HIDDEN_GAMES.has(game.slug)) return;
      if (p.needsServer && !game.fields.includes("server")) {
        needsServer.add(game.title);
        return;
      }
      seen.add(p.sku);
      if (!existing.has(p.sku)) added++;
      upsert.run(p.sku, game.slug, p.name, guessType(game.slug, p.name), p.usd, p.unit?.min ?? null, p.unit ? Math.min(p.unit.max, UNIT_MAX_CAP) : null, i, now);
    });
    let disabled = 0;
    const off = db.prepare("UPDATE products SET active = 0, updated_at = ? WHERE sku = ? AND active = 1");
    for (const sku of existing) if (!seen.has(sku)) disabled += Number(off.run(now, sku).changes);
    if (needsServer.size) log.warn(`Donix now requires a server for: ${[...needsServer].join(", ")} — hidden until the field is added in games.ts`);
    log.info(`catalog synced: ${seen.size} products (+${added} new, ${disabled} disabled)`);
    return { total: seen.size, added, disabled };
  });
}

export function getProduct(sku: string): ProductRow | undefined {
  return db.prepare("SELECT * FROM products WHERE sku = ? AND active = 1").get(sku) as ProductRow | undefined;
}

export function publicCatalog() {
  const rows = db.prepare("SELECT * FROM products WHERE active = 1 ORDER BY game, sort").all() as unknown as ProductRow[];
  const { updatedAt, ...rates } = getRates();
  const ctx = { markup: getMarkupPercent(), kgs: rates.KGS };
  const now = Date.now();
  return {
    products: rows.map((p) => {
      if (isUnitProduct(p)) {
        const u = unitPricing(p, ctx, now);
        const onSale = u.sale !== null;
        return {
          sku: p.sku,
          game: p.game,
          name: p.name,
          type: p.type,
          priceKgs: quantityPriceKgs(u.unit, p.unit_min!),
          ...(onSale ? { oldPriceKgs: u.regularMin, saleUntil: p.sale_until } : {}),
          unit: { min: p.unit_min!, max: p.unit_max!, priceKgs: u.unit, ...(onSale ? { oldPriceKgs: u.regularUnit } : {}) },
        };
      }
      const regular = priceKgs(p, ctx);
      const sale = salePriceKgs(p, regular, now);
      return {
        sku: p.sku,
        game: p.game,
        name: p.name,
        type: p.type,
        priceKgs: sale ?? regular,
        ...(sale !== null ? { oldPriceKgs: regular, saleUntil: p.sale_until } : {}),
      };
    }),
    rates,
    ratesUpdatedAt: updatedAt,
  };
}

export function adminProducts() {
  const rows = db.prepare("SELECT * FROM products WHERE active = 1 ORDER BY game, sort").all() as unknown as ProductRow[];
  const { KGS } = getRates();
  const ctx = { markup: getMarkupPercent(), kgs: KGS };
  const now = Date.now();
  return rows.map((p) => {
    const unit = isUnitProduct(p);
    const u = unit ? unitPricing(p, ctx, now) : null;
    const regular = u ? u.regularMin : priceKgs(p, ctx);
    return {
      sku: p.sku,
      game: p.game,
      name: p.name,
      type: p.type,
      usd: p.usd,
      costKgs: Math.ceil(p.usd * (unit ? p.unit_min! : 1) * KGS),
      autoPriceKgs: u ? u.autoMin : autoPriceKgs(p.usd, ctx),
      priceOverrideKgs: p.price_override_kgs,
      priceKgs: regular,
      salePriceKgs: p.sale_price_kgs,
      saleUntil: p.sale_until,
      saleActive: salePriceKgs(p, regular, now) !== null,
      unit: unit ? { min: p.unit_min!, max: p.unit_max!, costPerUnitKgs: p.usd * KGS } : null,
    };
  });
}

const MAX_KGS = 10_000_000;

function parseKgs(v: unknown, what: string): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", ".").replace(/\s/g, ""));
  if (!Number.isFinite(n) || n < 1 || n > MAX_KGS) throw new UserError(`${what}: целое число сомов от 1`);
  return Math.round(n);
}

function activeProduct(sku: string): ProductRow {
  const p = getProduct(sku);
  if (!p) throw new UserError("Товар не найден", 404);
  return p;
}

export function setPriceOverride(sku: string, value: unknown) {
  activeProduct(sku);
  const kgs = parseKgs(value, "Цена");
  db.prepare("UPDATE products SET price_override_kgs = ? WHERE sku = ?").run(kgs, sku);
  return adminProducts().find((p) => p.sku === sku)!;
}

export function setSale(sku: string, value: unknown, until: unknown) {
  const p = activeProduct(sku);
  const kgs = parseKgs(value, "Цена по акции");
  let untilIso: string | null = null;
  if (kgs !== null) {
    const regular = regularPriceKgs(p);
    if (kgs >= regular) throw new UserError(`Цена по акции должна быть меньше обычной (${regular} сом)`);
    if (until !== null && until !== undefined && until !== "") {
      const t = new Date(String(until));
      if (Number.isNaN(t.getTime())) throw new UserError("Неверная дата окончания акции");
      if (t.getTime() <= Date.now()) throw new UserError("Дата окончания акции уже прошла");
      untilIso = t.toISOString();
    }
  }
  db.prepare("UPDATE products SET sale_price_kgs = ?, sale_until = ? WHERE sku = ?").run(kgs, untilIso, sku);
  return adminProducts().find((x) => x.sku === sku)!;
}
