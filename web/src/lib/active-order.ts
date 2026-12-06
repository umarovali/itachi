const KEY = "itachi.activeOrder";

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
