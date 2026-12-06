import { db, nowIso } from "./db.ts";
import { getOrder, UserError, type Order } from "./orders.ts";

// Отзывы оставляют только покупатели: сайт помнит номера заказов, сделанных в этом браузере, и предлагает выполненные.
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

const normId = (id: string) => id.trim().toUpperCase().replace(/^#/, "");
const hasReview = (orderId: string) => !!db.prepare("SELECT 1 FROM reviews WHERE order_id = ?").get(orderId);

/**
 * Заказы, сделанные в браузере покупателя (сайт помнит их номера), к которым можно оставить отзыв:
 * выполнены и без отзыва. Номер заказа знает только тот, кто его оформил.
 */
export function checkReviewAccess(orderIds: string[]) {
  const ids = [...new Set(orderIds.map(normId).filter(Boolean))].slice(0, 50);
  const found = ids.map((id) => getOrder(id)).filter((o): o is Order => !!o);
  const done = found.filter((o) => o.status === "completed");
  const free = done.filter((o) => !hasReview(o.id)).sort((x, y) => y.created_at.localeCompare(x.created_at));
  return {
    ok: true as const,
    orders: free.map((o) => ({ orderId: o.id, game: o.game, productName: o.product_name, nickname: o.nickname, createdAt: o.created_at })),
    /** заказы ещё в работе — отзыв появится позже */
    pending: found.length - done.length,
    /** к скольким выполненным отзыв уже оставлен */
    reviewed: done.length - free.length,
  };
}

export function createReview(input: { orderId: string; name: string; rating: number; text: string }) {
  const order = getOrder(normId(input.orderId));
  if (!order) throw new UserError("Заказ не найден");
  if (order.status !== "completed") throw new UserError("Отзыв можно оставить после выполнения заказа.");
  if (hasReview(order.id)) throw new UserError("Отзыв к этому заказу уже оставлен.");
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
