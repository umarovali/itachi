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

const TG_KEY = "faapay.telegram";

export function saveTelegram(telegram: string): void {
  try {
    localStorage.setItem(TG_KEY, telegram);
  } catch {}
}

const UID_KEY = "faapay.uid";

/** Игровой ID последнего заказа: подставляется в форму отзыва */
export function savePlayerId(uid: string): void {
  try {
    if (uid) localStorage.setItem(UID_KEY, uid);
  } catch {}
}

export function loadPlayerId(): string {
  try {
    return localStorage.getItem(UID_KEY) ?? "";
  } catch {
    return "";
  }
}

export function loadTelegram(): string {
  try {
    return localStorage.getItem(TG_KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearActiveOrder(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
