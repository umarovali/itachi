import { config } from "./config.ts";
import { DonixError } from "./donix-error.ts";
import { mockDonix } from "./donix-mock.ts";

export { DonixError };

export type DonixOrderStatus = "processing" | "completed" | "failed" | "refunded";

export interface DonixProduct {
  sku: string;
  name: string;
  usd: number;
  game?: string;
  unit?: { min: number; max: number };
  orderable?: boolean;
  needsServer?: boolean;
}

export type DonixValidateError = "invalid_uid" | "invalid_server" | "unavailable" | "no_nickname";

export interface DonixValidateResult {
  ok: boolean;
  nickname?: string;
  error?: DonixValidateError;
}

export interface DonixOrder {
  orderId: string;
  status: DonixOrderStatus;
  priceUsd?: number;
}

export interface DonixOrderInput {
  externalId: string;
  sku: string;
  uid: string;
  server?: string;
  quantity?: number;
}

export interface DonixClient {
  ping(): Promise<boolean>;
  balance(): Promise<{ amount: number; currency: string }>;
  products(): Promise<DonixProduct[]>;
  validate(sku: string, uid: string, server?: string): Promise<DonixValidateResult>;
  createOrder(input: DonixOrderInput): Promise<DonixOrder>;
  getOrder(orderId: string): Promise<DonixOrder>;
  telegramStarsUsd?(stars: number): Promise<number>;
}

export const isTelegramSku = (sku: string) => sku.toLowerCase().startsWith("telegram-");
export const telegramUsername = (uid: string) => uid.trim().replace(/^@/, "");
const VALIDATE_ERRORS: Record<string, DonixValidateError> = {
  invalid_uid: "invalid_uid",
  invalid_id: "invalid_uid",
  server_required: "invalid_server",
  invalid_server: "invalid_server",
  product_not_found: "unavailable",
  code_delivery_not_supported: "unavailable",
  custom_amount_not_supported: "unavailable",
};
const premiumMonths = (sku: string) => Number(/(\d+)m$/i.exec(sku)?.[1] ?? 0);

type Json = Record<string, unknown>;
const asObj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const errorCode = (o: Json): string | undefined =>
  [o.code, asObj(o.error).code, asObj(o.message).code, o.message, o.error].find((v): v is string => typeof v === "string" && /^[a-z]+(_[a-z]+)+$/.test(v));
const pickStr = (o: Json, ...keys: string[]): string | undefined => {
  for (const k of keys) if (typeof o[k] === "string" && o[k]) return o[k] as string;
  for (const k of keys) if (typeof o[k] === "number") return String(o[k]);
  return undefined;
};
const pickNum = (o: Json, ...keys: string[]): number | undefined => {
  for (const k of keys) {
    const n = Number(o[k]);
    if (o[k] !== undefined && o[k] !== null && o[k] !== "" && Number.isFinite(n)) return n;
  }
  return undefined;
};
const unwrap = (v: unknown): unknown => {
  const o = asObj(v);
  return o.data !== undefined ? o.data : v;
};

const STATUSES: DonixOrderStatus[] = ["processing", "completed", "failed", "refunded"];
export const toStatus = (v: unknown): DonixOrderStatus => (STATUSES.includes(v as DonixOrderStatus) ? (v as DonixOrderStatus) : "processing");

function parseOrder(raw: unknown): DonixOrder {
  const o = asObj(unwrap(raw));
  const nested = asObj(o.order);
  const src = Object.keys(nested).length ? nested : o;
  return {
    orderId: pickStr(src, "order_id", "id", "orderId") ?? "",
    status: toStatus(src.status),
    priceUsd: pickNum(src, "price", "amount", "cost"),
  };
}

class HttpDonix implements DonixClient {
  private async call(method: "GET" | "POST", path: string, body?: unknown): Promise<unknown> {
    const res = await fetch(`${config.donix.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${config.donix.apiKey}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text };
    }
    if (!res.ok) {
      const o = asObj(data);
      const code = errorCode(o) ?? (res.status === 401 ? "unauthorized" : `http_${res.status}`);
      throw new DonixError(code, res.status, pickStr(o, "message") ?? code);
    }
    return data;
  }

  async ping() {
    await this.call("GET", "/ping");
    return true;
  }

  async balance() {
    const o = asObj(unwrap(await this.call("GET", "/balance")));
    return { amount: pickNum(o, "balance", "amount") ?? 0, currency: pickStr(o, "currency") ?? "USD" };
  }

  async products() {
    const data = unwrap(await this.call("GET", "/products"));
    const list = Array.isArray(data) ? data : (asObj(data).products as unknown[]) ?? [];
    return list
      .map((item): DonixProduct | null => {
        const o = asObj(item);
        const sku = pickStr(o, "sku", "id");
        const usd = pickNum(o, "price", "partner_price", "cost");
        if (!sku || usd === undefined) return null;
        const tg = asObj(o.telegram);
        const min = pickNum(tg, "min");
        const max = pickNum(tg, "max");
        const unit = tg.unit && min !== undefined && max !== undefined ? { min, max } : undefined;
        return { sku, name: pickStr(o, "name", "title") ?? sku, usd, game: pickStr(o, "game", "game_slug", "category"), unit, orderable: o.orderable !== false, needsServer: asObj(o.server).required === true };
      })
      .filter((p): p is DonixProduct => p !== null);
  }

  async validate(sku: string, uid: string, server?: string): Promise<DonixValidateResult> {
    if (isTelegramSku(sku)) return this.telegramCheck(telegramUsername(uid));
    try {
      const o = asObj(unwrap(await this.call("POST", "/validate", { sku, uid, ...(server ? { server } : {}) })));
      const valid = o.valid ?? o.ok ?? o.success ?? true;
      return valid
        ? { ok: true, nickname: pickStr(o, "player_name", "nickname", "username") }
        : { ok: false, error: VALIDATE_ERRORS[pickStr(o, "code") ?? ""] ?? "invalid_uid" };
    } catch (e) {
      const error = e instanceof DonixError ? VALIDATE_ERRORS[e.code] : undefined;
      if (error) return { ok: false, error };
      throw e;
    }
  }

  private async telegramCheck(username: string): Promise<DonixValidateResult> {
    try {
      const o = asObj(unwrap(await this.call("POST", "/telegram/check", { username })));
      const name = pickStr(o, "name", "player_name") ?? "";
      if (o.valid === false || /^Telegram: Contact @/i.test(name)) return { ok: false, error: "invalid_uid" };
      return { ok: true, nickname: name || pickStr(o, "username") };
    } catch (e) {
      if (e instanceof DonixError && (e.code === "invalid_telegram_username" || e.httpStatus === 400)) return { ok: false, error: "invalid_uid" };
      throw e;
    }
  }

  async telegramStarsUsd(stars: number) {
    const o = asObj(unwrap(await this.call("POST", "/telegram/quote", { stars })));
    const usd = pickNum(o, "price");
    if (usd === undefined) throw new DonixError("bad_quote", 502);
    return usd;
  }

  async createOrder(input: DonixOrderInput) {
    if (isTelegramSku(input.sku)) {
      const months = premiumMonths(input.sku);
      const raw = await this.call("POST", "/telegram-order", {
        external_id: input.externalId,
        username: telegramUsername(input.uid),
        ...(months ? { premium: months } : { stars: input.quantity }),
      });
      return parseOrder(raw);
    }
    const raw = await this.call("POST", "/order", {
      external_id: input.externalId,
      sku: input.sku,
      uid: input.uid,
      ...(input.server ? { server: input.server } : {}),
    });
    return parseOrder(raw);
  }

  async getOrder(orderId: string) {
    return parseOrder(await this.call("GET", `/order/${encodeURIComponent(orderId)}`));
  }
}

export const donix: DonixClient = config.donix.mock ? mockDonix : new HttpDonix();
