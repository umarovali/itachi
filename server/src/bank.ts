import { createHash, timingSafeEqual } from "node:crypto";
import { EventEmitter } from "node:events";
import { config } from "./config.ts";
import { db, getSetting, nowIso, setSetting } from "./db.ts";
import { log } from "./log.ts";
import { confirmPayment, getOrder, orderEvents, type Order } from "./orders.ts";

export const BANK_MODES = ["log", "hint", "auto"] as const;
export type BankMode = (typeof BANK_MODES)[number];

export interface BankPayment {
  id: number;
  amount: number | null;
  text: string;
  duplicate: number;
  order_id: string | null;
  verdict: "match" | "late" | "duplicate" | "ambiguous" | "settled" | null;
  verdict_orders: string | null;
  received_at: string;
}

type Verdict =
  | { kind: "idle" }
  | { kind: "settled"; orderId: string }
  | { kind: "match" | "late" | "duplicate"; orderId: string }
  | { kind: "ambiguous"; orderIds: string[] };

export interface BankNotice {
  kind: "match" | "late" | "duplicate" | "ambiguous" | "auto";
  payment: BankPayment;
  orderIds: string[];
}

export const bankEvents = new EventEmitter<{ notice: [BankNotice] }>();

const DUPLICATE_WINDOW_MS = 60_000;
const MIN_KEY_LENGTH = 24;

export function getBankMode(): BankMode {
  const mode = getSetting("bank_mode");
  return BANK_MODES.find((m) => m === mode) ?? "log";
}

export function setBankMode(mode: BankMode): void {
  setSetting("bank_mode", mode);
}

export const bankEnabled = (): boolean => config.bankHookKey.length >= MIN_KEY_LENGTH;

export function isBankKey(key: string): boolean {
  if (!bankEnabled()) return false;
  const digest = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(key), digest(config.bankHookKey));
}

const NUMBER = String.raw`\d[\d \u00a0\u202f.,]*`;
const CURRENCY = String.raw`(?:KGS|сом)`;
const BALANCE_RE = new RegExp(String.raw`(?:Доступно|Остаток|Баланс)[^\d\n]*(?:${NUMBER})?\s*${CURRENCY}?`, "gi");
const DEPOSIT_RE = new RegExp(String.raw`Пополнение\s*:?\s*\+?\s*(${NUMBER})\s*${CURRENCY}`, "i");
const REVERSAL_RE = /отмен|возврат|отклон|ошибк|неуспеш/i;

function parseNumber(raw: string): number | null {
  const compact = raw.replace(/[\s\u00a0\u202f]/g, "");
  const m = compact.match(/^(\d+(?:[.,]\d{3})*)(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  const value = Number(`${m[1].replace(/[.,]/g, "")}.${m[2] ?? "0"}`);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function parseDeposit(raw: string): { text: string; amount: number | null } | null {
  if (!/пополнени/i.test(raw)) return null;
  const text = raw.replace(BALANCE_RE, "").replace(/[ \t]+/g, " ").trim().slice(0, 300);
  const m = REVERSAL_RE.test(text) ? null : text.match(DEPOSIT_RE);
  return { text, amount: m ? parseNumber(m[1]) : null };
}

export function recentBankPayments(limit = 10): BankPayment[] {
  return db.prepare("SELECT * FROM bank_payments ORDER BY id DESC LIMIT ?").all(limit) as unknown as BankPayment[];
}

function link(paymentId: number, orderId: string): boolean {
  return db.prepare("UPDATE OR IGNORE bank_payments SET order_id = ? WHERE id = ? AND order_id IS NULL").run(orderId, paymentId).changes > 0;
}

function freePayments(order: Order): BankPayment[] {
  return db
    .prepare("SELECT * FROM bank_payments WHERE order_id IS NULL AND amount = ? AND received_at >= ? ORDER BY duplicate, id")
    .all(order.amount, order.created_at) as unknown as BankPayment[];
}

function evaluate(p: BankPayment): Verdict {
  if (p.amount === null || p.order_id) return { kind: "idle" };
  const candidates = db
    .prepare(`
      SELECT id, status, expires_at, confirmed_at FROM orders o
      WHERE amount = ? AND created_at <= ?
        AND NOT EXISTS (SELECT 1 FROM bank_payments b WHERE b.order_id = o.id)
        AND (status = 'payment_check'
          OR (expires_at >= ? AND status != 'rejected' AND (status != 'expired' OR finished_at > ?)))
      ORDER BY created_at`)
    .all(p.amount, p.received_at, p.received_at, p.received_at) as { id: string; status: string; expires_at: string; confirmed_at: string | null }[];

  const [only] = candidates;
  if (!candidates.some((o) => o.status === "payment_check"))
    return candidates.length === 1 && only.confirmed_at ? { kind: "settled", orderId: only.id } : { kind: "idle" };
  if (candidates.length > 1) return { kind: "ambiguous", orderIds: candidates.map((o) => o.id) };
  if (only.expires_at < p.received_at) return { kind: "late", orderId: only.id };
  return { kind: p.duplicate ? "duplicate" : "match", orderId: only.id };
}

async function act(p: BankPayment, v: Verdict): Promise<void> {
  if (v.kind === "idle") return;
  const orderIds = v.kind === "ambiguous" ? v.orderIds : [v.orderId];
  db.prepare("UPDATE bank_payments SET verdict = ?, verdict_orders = ? WHERE id = ?").run(v.kind, orderIds.join(","), p.id);
  if (v.kind === "settled") {
    link(p.id, v.orderId);
    log.info(`bank #${p.id}: linked to already confirmed order ${v.orderId}`);
    return;
  }
  const mode = getBankMode();
  log.info(`bank #${p.id}: ${p.amount} KGS → ${v.kind} ${orderIds.join(", ")} (mode ${mode})`);
  if (mode === "log") return;
  if (mode === "auto" && v.kind === "match") {
    if (!link(p.id, v.orderId)) return;
    const confirmed = confirmPayment(v.orderId);
    bankEvents.emit("notice", { kind: "auto", payment: p, orderIds });
    await confirmed;
    return;
  }
  bankEvents.emit("notice", { kind: v.kind, payment: p, orderIds });
}

export function receiveBankNotification(raw: string): void {
  const parsed = parseDeposit(raw);
  if (!parsed) {
    log.info("bank: notification is not a deposit — ignored");
    return;
  }
  const receivedAt = nowIso();
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
  const duplicate = db.prepare("SELECT 1 FROM bank_payments WHERE text = ? AND received_at > ?").get(parsed.text, since) ? 1 : 0;
  const { lastInsertRowid } = db
    .prepare("INSERT INTO bank_payments (amount, text, duplicate, received_at) VALUES (?, ?, ?, ?)")
    .run(parsed.amount, parsed.text, duplicate, receivedAt);
  const payment = db.prepare("SELECT * FROM bank_payments WHERE id = ?").get(lastInsertRowid) as unknown as BankPayment;
  if (payment.amount === null) log.warn(`bank #${payment.id}: amount not recognized`);
  else log.info(`bank #${payment.id}: received ${payment.amount} KGS${duplicate ? " (possible duplicate)" : ""}`);
  act(payment, evaluate(payment)).catch((e) => log.error(`bank #${payment.id} failed`, e));
}

async function onCustomerPaid(orderId: string): Promise<void> {
  const order = getOrder(orderId);
  if (order?.status !== "payment_check") return;
  const found = freePayments(order).map((payment) => ({ payment, verdict: evaluate(payment) }));
  const best = found.find((f) => f.verdict.kind === "match") ?? found.find((f) => f.verdict.kind !== "idle");
  if (best) await act(best.payment, best.verdict);
}

export function startBankMatching(): void {
  if (!bankEnabled()) {
    log.warn(`BANK_HOOK_KEY не задан или короче ${MIN_KEY_LENGTH} символов — уведомления банка не принимаются`);
    return;
  }
  log.info(`Уведомления банка: режим ${getBankMode()}`);
  orderEvents.on("event", ({ kind, order }) => {
    if (kind === "paid") {
      setImmediate(() => onCustomerPaid(order.id).catch((e) => log.error(`bank match for ${order.id} failed`, e)));
      return;
    }
    if (kind !== "changed" || order.status !== "confirmed") return;
    if (db.prepare("SELECT 1 FROM bank_payments WHERE order_id = ?").get(order.id)) return;
    const [payment] = freePayments(order);
    if (payment) link(payment.id, order.id);
  });
}
