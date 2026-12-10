import { db } from "./db.ts";
import { getRates } from "./rates.ts";

export interface AnalyticsQuery {
  from: string | null;
  to: string | null;
  tzMinutes: number;
}

interface Totals {
  orders: number;
  revenue: number;
  costUsd: number;
  discount: number;
}

const DONE = "status = 'completed'";

function range(q: { from: string | null; to: string | null }, column: string): { sql: string; params: string[] } {
  const parts: string[] = [];
  const params: string[] = [];
  if (q.from) {
    parts.push(`${column} >= ?`);
    params.push(q.from);
  }
  if (q.to) {
    parts.push(`${column} < ?`);
    params.push(q.to);
  }
  return { sql: parts.length ? " AND " + parts.join(" AND ") : "", params };
}

function totals(q: { from: string | null; to: string | null }): Totals {
  const r = range(q, "finished_at");
  return db
    .prepare(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(amount),0) AS revenue, COALESCE(SUM(cost_usd),0) AS costUsd,
              COALESCE(SUM(base_price - amount),0) AS discount
       FROM orders WHERE ${DONE}${r.sql}`,
    )
    .get(...r.params) as unknown as Totals;
}

export function analytics(q: AnalyticsQuery) {
  const kgs = getRates().KGS;
  const profit = (revenue: number, costUsd: number) => Math.round(revenue - costUsd * kgs);
  const shape = (t: Totals) => ({
    orders: t.orders,
    revenue: t.revenue,
    profit: profit(t.revenue, t.costUsd),
    costKgs: Math.round(t.costUsd * kgs),
    discount: t.discount,
    avgCheck: t.orders ? Math.round(t.revenue / t.orders) : 0,
  });

  const done = range(q, "finished_at");
  const current = totals(q);

  let previous: ReturnType<typeof shape> | null = null;
  if (q.from && q.to) {
    const len = Date.parse(q.to) - Date.parse(q.from);
    previous = shape(totals({ from: new Date(Date.parse(q.from) - len).toISOString(), to: q.from }));
  }

  const shift = `'${q.tzMinutes >= 0 ? "+" : ""}${Math.trunc(q.tzMinutes)} minutes'`;
  const series = (
    db
      .prepare(
        `SELECT strftime('%Y-%m-%d', finished_at, ${shift}) AS bucket, COUNT(*) AS orders,
                COALESCE(SUM(amount),0) AS revenue, COALESCE(SUM(cost_usd),0) AS costUsd
         FROM orders WHERE ${DONE}${done.sql} GROUP BY bucket ORDER BY bucket`,
      )
      .all(...done.params) as { bucket: string; orders: number; revenue: number; costUsd: number }[]
  ).map((s) => ({ bucket: s.bucket, orders: s.orders, revenue: s.revenue, profit: profit(s.revenue, s.costUsd) }));

  const games = (
    db
      .prepare(
        `SELECT game, COUNT(*) AS orders, COALESCE(SUM(amount),0) AS revenue, COALESCE(SUM(cost_usd),0) AS costUsd
         FROM orders WHERE ${DONE}${done.sql} GROUP BY game ORDER BY revenue DESC`,
      )
      .all(...done.params) as { game: string; orders: number; revenue: number; costUsd: number }[]
  ).map((g) => ({ game: g.game, orders: g.orders, revenue: g.revenue, profit: profit(g.revenue, g.costUsd) }));

  const products = (
    db
      .prepare(
        `SELECT sku, game, MAX(product_name) AS name, COUNT(*) AS orders, COALESCE(SUM(amount),0) AS revenue, COALESCE(SUM(cost_usd),0) AS costUsd
         FROM orders WHERE ${DONE}${done.sql} GROUP BY sku ORDER BY revenue DESC LIMIT 10`,
      )
      .all(...done.params) as { sku: string; game: string; name: string; orders: number; revenue: number; costUsd: number }[]
  ).map((p) => ({ sku: p.sku, game: p.game, name: p.name, orders: p.orders, revenue: p.revenue, profit: profit(p.revenue, p.costUsd) }));

  const created = range(q, "created_at");
  const outcomes = Object.fromEntries(
    (
      db
        .prepare(`SELECT status, COUNT(*) AS n FROM orders WHERE 1=1${created.sql} GROUP BY status`)
        .all(...created.params) as { status: string; n: number }[]
    ).map((r) => [r.status, r.n]),
  );

  const promos = db
    .prepare(
      `SELECT promo_code AS code, COUNT(*) AS orders, COALESCE(SUM(base_price - amount),0) AS discount
       FROM orders WHERE ${DONE} AND promo_code IS NOT NULL${done.sql} GROUP BY promo_code ORDER BY orders DESC LIMIT 10`,
    )
    .all(...done.params) as { code: string; orders: number; discount: number }[];

  return { kgsPerUsd: kgs, totals: shape(current), previous, series, games, products, outcomes, promos };
}
