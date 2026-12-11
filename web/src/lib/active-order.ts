import type { Order } from "./api";

const KEY = "faapay.activeOrder";

export function saveActiveOrder(game: string, id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ game, id }));
  } catch {}
}

export function loadActiveOrder(game: string): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as { game?: string; id?: string } | null;
    return v?.game === game && typeof v.id === "string" ? v.id : null;
  } catch {
    return null;
  }
}

const MY_ORDERS_KEY = "faapay.myOrders";

/** Номера заказов, сделанных в этом браузере (новые первыми): по ним предлагаем оставить отзыв */
export function rememberOrder(id: string): void {
  try {
    const list = myOrderIds().filter((x) => x !== id);
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify([id, ...list].slice(0, 50)));
  } catch {}
}

export function myOrderIds(): string[] {
  const ids: string[] = [];
  try {
    const v = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) ?? "[]") as unknown;
    if (Array.isArray(v)) ids.push(...v.filter((x): x is string => typeof x === "string"));
    // заказ, сделанный до этого обновления, лежит только как «активный»
    const active = JSON.parse(localStorage.getItem(KEY) ?? "null") as { id?: string } | null;
    if (typeof active?.id === "string" && !ids.includes(active.id)) ids.push(active.id);
  } catch {}
  return ids.slice(0, 50);
}

export function clearActiveOrder(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

const ORDER_CACHE_KEY = "faapay.orderCache";

export function cachedOrders(): Order[] {
  try {
    const v = JSON.parse(localStorage.getItem(ORDER_CACHE_KEY) ?? "{}") as Record<string, Order>;
    const ids = myOrderIds();
    return ids.map((id) => v[id]).filter((o): o is Order => !!o && typeof o.id === "string");
  } catch {
    return [];
  }
}

export function cacheOrders(list: Order[]): void {
  try {
    const keep = new Set(myOrderIds());
    const v = JSON.parse(localStorage.getItem(ORDER_CACHE_KEY) ?? "{}") as Record<string, Order>;
    for (const o of list) v[o.id] = o;
    for (const id of Object.keys(v)) if (!keep.has(id)) delete v[id];
    localStorage.setItem(ORDER_CACHE_KEY, JSON.stringify(v));
  } catch {}
}
