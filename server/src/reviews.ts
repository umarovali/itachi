import { db, nowIso } from "./db.ts";
import { getOrder, UserError, type Order } from "./orders.ts";

// Отзывы оставляют только покупатели: нужны Telegram и игровой ID (UID или ник), указанные в выполненном заказе.
// Один заказ — один отзыв. Отзывы хранятся в базе навсегда; скрыть или удалить их может только админ.

export interface Review {
  id: number;
  orderId: string;
  game: string;
  productName: string;
  name: string;
  rating: number;
  text: string;
  hidden: boolean;
  createdAt: string;
}

interface ReviewRow {
  id: number;
  order_id: string;
  game: string;
  product_name: string;
  name: string;
  rating: number;
  text: string;
  hidden: number;
  created_at: string;
}

const toReview = (r: ReviewRow): Review => ({
  id: r.id,
  orderId: r.order_id,
  game: r.game,
  productName: r.product_name,
  name: r.name,
  rating: r.rating,
  text: r.text,
  hidden: r.hidden === 1,
  createdAt: r.created_at,
});

/** Для сайта: без номера заказа и служебных полей */
const publicReview = (r: Review) => ({ id: r.id, game: r.game, productName: r.productName, name: r.name, rating: r.rating, text: r.text, createdAt: r.createdAt });

const sameTelegram = (a: string, b: string) => a.trim().replace(/^@/, "").toLowerCase() === b.trim().replace(/^@/, "").toLowerCase();

const sameUid = (a: string | undefined, b: string) => (a ?? "").trim().toLowerCase() === b.trim().toLowerCase();

/** Выполненные заказы покупателя (Telegram + игровой ID), к которым ещё нет отзыва; новые сверху */
function reviewableOrders(telegram: string, uid: string): Order[] {
  const tg = telegram.trim().replace(/^@/, "");
  if (tg.length < 2 || !uid.trim()) throw new UserError("Покупка не найдена. Проверь Telegram и игровой ID.");
  const ids = db
    .prepare("SELECT id FROM orders WHERE lower(ltrim(trim(telegram), '@')) = ? ORDER BY created_at DESC LIMIT 200")
    .all(tg.toLowerCase()) as { id: string }[];
  const mine = ids.map((r) => getOrder(r.id)).filter((o): o is Order => !!o && sameTelegram(o.telegram, telegram) && sameUid(o.fields.uid, uid));
  if (!mine.length) throw new UserError("Покупка не найдена. Проверь Telegram и игровой ID.");
  const done = mine.filter((o) => o.status === "completed");
  if (!done.length) throw new UserError("Отзыв можно оставить после выполнения заказа.");
  const free = done.filter((o) => !db.prepare("SELECT 1 FROM reviews WHERE order_id = ?").get(o.id));
  if (!free.length) throw new UserError("Ты уже оставил отзыв на все свои покупки.");
  return free;
}

export function checkReviewAccess(telegram: string, uid: string) {
  const orders = reviewableOrders(telegram, uid).map((o) => ({ orderId: o.id, game: o.game, productName: o.product_name, nickname: o.nickname, createdAt: o.created_at }));
  return { ok: true as const, orders };
}

export function createReview(input: { orderId?: string; telegram: string; uid: string; name: string; rating: number; text: string }) {
  const free = reviewableOrders(input.telegram, input.uid);
  const order = free.find((o) => o.id === input.orderId) ?? free[0]!;
  const name = input.name.replace(/\s+/g, " ").trim() || order.nickname?.trim() || "";
  const text = input.text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (name.length < 2 || name.length > 32) throw new UserError("Укажи имя: от 2 до 32 символов.");
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new UserError("Поставь оценку от 1 до 5 звёзд.");
  if (text.length < 5 || text.length > 600) throw new UserError("Напиши отзыв: от 5 до 600 символов.");
  const id = db
    .prepare("INSERT INTO reviews (order_id, game, product_name, name, rating, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(order.id, order.game, order.product_name, name, input.rating, text, nowIso()).lastInsertRowid;
  return publicReview(getReview(Number(id))!);
}

export function getReview(id: number): Review | undefined {
  const row = db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) as ReviewRow | undefined;
  return row && toReview(row);
}

/** Страница отзывов: видимые отзывы (новые сверху), средняя оценка и сколько отзывов на каждую звезду */
export function publicReviews() {
  const rows = (db.prepare("SELECT * FROM reviews WHERE hidden = 0 ORDER BY created_at DESC LIMIT 500").all() as unknown as ReviewRow[]).map(toReview);
  const stats = db.prepare("SELECT rating, COUNT(*) AS n FROM reviews WHERE hidden = 0 GROUP BY rating").all() as { rating: number; n: number }[];
  const distribution: Record<string, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let sum = 0;
  for (const s of stats) {
    distribution[s.rating] = s.n;
    count += s.n;
    sum += s.rating * s.n;
  }
  return { average: count ? Math.round((sum / count) * 10) / 10 : 0, count, distribution, reviews: rows.map(publicReview) };
}

export function listReviews(): Review[] {
  return (db.prepare("SELECT * FROM reviews ORDER BY created_at DESC LIMIT 1000").all() as unknown as ReviewRow[]).map(toReview);
}

export function setReviewHidden(id: number, hidden: boolean): Review {
  if (db.prepare("UPDATE reviews SET hidden = ? WHERE id = ?").run(hidden ? 1 : 0, id).changes === 0) throw new UserError("Отзыв не найден", 404);
  return getReview(id)!;
}

export function deleteReview(id: number): void {
  if (db.prepare("DELETE FROM reviews WHERE id = ?").run(id).changes === 0) throw new UserError("Отзыв не найден", 404);
}
