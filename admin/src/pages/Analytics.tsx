import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError, GAME_TITLES, type Analytics, type AnalyticsRow } from "../api";

type Preset = "today" | "yesterday" | "7d" | "30d" | "month" | "prevMonth" | "year" | "all" | "custom";

const PRESETS: { id: Preset; label: string }[] = [
  { id: "today", label: "Сегодня" },
  { id: "yesterday", label: "Вчера" },
  { id: "7d", label: "7 дней" },
  { id: "30d", label: "30 дней" },
  { id: "month", label: "Этот месяц" },
  { id: "prevMonth", label: "Прошлый месяц" },
  { id: "year", label: "Этот год" },
  { id: "all", label: "Всё время" },
  { id: "custom", label: "Свой период" },
];

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_FULL = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

const som = (n: number) => `${n.toLocaleString("ru-RU")} сом`;
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

function presetRange(p: Preset, custom: { from: string; to: string }): { from: Date | null; to: Date | null } {
  const today = startOfDay(new Date());
  switch (p) {
    case "today":
      return { from: today, to: addDays(today, 1) };
    case "yesterday":
      return { from: addDays(today, -1), to: today };
    case "7d":
      return { from: addDays(today, -6), to: addDays(today, 1) };
    case "30d":
      return { from: addDays(today, -29), to: addDays(today, 1) };
    case "month":
      return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: addDays(today, 1) };
    case "prevMonth":
      return { from: new Date(today.getFullYear(), today.getMonth() - 1, 1), to: new Date(today.getFullYear(), today.getMonth(), 1) };
    case "year":
      return { from: new Date(today.getFullYear(), 0, 1), to: addDays(today, 1) };
    case "all":
      return { from: null, to: null };
    case "custom":
      return {
        from: custom.from ? parseDay(custom.from) : null,
        to: custom.to ? addDays(parseDay(custom.to), 1) : null,
      };
  }
}

interface Bucket extends AnalyticsRow {
  key: string;
  label: string;
  title: string;
}

function buildBuckets(series: Analytics["series"], from: Date | null, to: Date | null): Bucket[] {
  const byDay = new Map(series.map((s) => [s.bucket, s]));
  const first = from ?? (series.length ? parseDay(series[0].bucket) : null);
  const end = to ?? addDays(startOfDay(new Date()), 1);
  if (!first || first >= end) return [];
  const days: Bucket[] = [];
  for (let d = first; d < end; d = addDays(d, 1)) {
    const k = dayKey(d);
    const s = byDay.get(k);
    days.push({
      key: k,
      label: `${d.getDate()} ${MONTHS[d.getMonth()]}`,
      title: d.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long", year: "numeric" }),
      orders: s?.orders ?? 0,
      revenue: s?.revenue ?? 0,
      profit: s?.profit ?? 0,
    });
  }
  if (days.length <= 92) return days;
  const months = new Map<string, Bucket>();
  for (const d of days) {
    const k = d.key.slice(0, 7);
    const m = months.get(k);
    if (m) {
      m.orders += d.orders;
      m.revenue += d.revenue;
      m.profit += d.profit;
    } else {
      const [y, mo] = k.split("-").map(Number);
      months.set(k, { key: k, label: `${MONTHS[mo - 1]} ${String(y).slice(2)}`, title: `${MONTHS_FULL[mo - 1]} ${y}`, orders: d.orders, revenue: d.revenue, profit: d.profit });
    }
  }
  return [...months.values()];
}

function Delta({ now, before }: { now: number; before: number | undefined }) {
  if (before === undefined) return null;
  if (before === 0) return now > 0 ? <small className="delta delta--up">▲ было 0</small> : <small className="delta">без изменений</small>;
  const pct = Math.round(((now - before) / Math.abs(before)) * 100);
  if (pct === 0) return <small className="delta">≈ как раньше</small>;
  return (
    <small className={`delta ${pct > 0 ? "delta--up" : "delta--down"}`} title={`Прошлый такой же период: ${before.toLocaleString("ru-RU")}`}>
      {pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% к прошлому периоду
    </small>
  );
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function Chart({ buckets, metric }: { buckets: Bucket[]; metric: "revenue" | "profit" | "orders" }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...buckets.map((b) => b[metric]), 0));
  const fmt = (n: number) => (metric === "orders" ? n.toLocaleString("ru-RU") : som(n));
  const step = Math.max(1, Math.ceil(buckets.length / 12));
  const h = hover === null ? null : buckets[hover];

  return (
    <div className="chart" onMouseLeave={() => setHover(null)}>
      <div className="chart__axis" aria-hidden>
        {[max, max / 2, 0].map((v) => (
          <span key={v}>{metric === "orders" ? v : v >= 1000 ? `${(v / 1000).toLocaleString("ru-RU")}k` : v}</span>
        ))}
      </div>
      <div className="chart__plot">
        <div className="chart__grid" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <div className="chart__bars" role="list">
          {buckets.map((b, i) => {
            const v = Math.max(b[metric], 0);
            return (
              <div
                key={b.key}
                role="listitem"
                className={`chart__col ${hover === i ? "chart__col--hover" : ""}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${b.title}: ${fmt(b[metric])}`}
              >
                <span className="chart__bar" style={{ height: v ? `max(${(v / max) * 100}%, 3px)` : 0 }} />
                <span className={`chart__label ${i % step === 0 ? "" : "chart__label--hidden"}`}>{b.label}</span>
              </div>
            );
          })}
        </div>
        {h && hover !== null && (
          <div
            className="chart__tip"
            style={{
              left: `${((hover + 0.5) / buckets.length) * 100}%`,
              transform: `translateX(${hover / buckets.length < 0.2 ? "-10%" : hover / buckets.length > 0.8 ? "-90%" : "-50%"})`,
            }}
          >
            <b>{h.title}</b>
            <span>Заказов: {h.orders}</span>
            <span>Выручка: {som(h.revenue)}</span>
            <span>Прибыль: ≈ {som(h.profit)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Share({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <span className="share" title={`${pct.toFixed(1)}% выручки`}>
      <span className="share__bar" style={{ width: `${pct}%` }} />
    </span>
  );
}

export default function AnalyticsPage({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [preset, setPreset] = useState<Preset>("7d");
  const [custom, setCustom] = useState(() => {
    const t = startOfDay(new Date());
    return { from: dayKey(addDays(t, -13)), to: dayKey(t) };
  });
  const [metric, setMetric] = useState<"revenue" | "profit" | "orders">("revenue");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const range = useMemo(() => presetRange(preset, custom), [preset, custom]);
  const invalid = preset === "custom" && range.from && range.to && range.from >= range.to;

  const load = useCallback(async () => {
    if (invalid) return;
    setLoading(true);
    try {
      setData(await api.analytics({ from: range.from?.toISOString() ?? null, to: range.to?.toISOString() ?? null }));
      setError("");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onUnauthorized();
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [range, invalid, onUnauthorized]);

  useEffect(() => {
    void load();
  }, [load]);

  const buckets = useMemo(() => (data ? buildBuckets(data.series, range.from, range.to) : []), [data, range]);
  const t = data?.totals;
  const prev = data?.previous ?? undefined;
  const created = data ? Object.values(data.outcomes).reduce((a, b) => a + (b ?? 0), 0) : 0;
  const completed = data?.outcomes.completed ?? 0;
  const lost = (data?.outcomes.expired ?? 0) + (data?.outcomes.rejected ?? 0);
  const refunds = (data?.outcomes.customer_refunded ?? 0) + (data?.outcomes.refunded ?? 0) + (data?.outcomes.failed ?? 0);

  return (
    <div className="analytics">
      <section className="toolbar">
        <div className="tabs" role="tablist" aria-label="Период">
          {PRESETS.map((p) => (
            <button key={p.id} role="tab" aria-selected={preset === p.id} className={`tab ${preset === p.id ? "tab--active" : ""}`} onClick={() => setPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="period">
            <label>
              с <input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
            </label>
            <label>
              по <input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
            </label>
          </div>
        )}
        {loading && <span className="spinner spinner--sm" aria-label="Загрузка" />}
      </section>

      {invalid && <div className="note note--bad">Дата начала должна быть не позже даты конца.</div>}
      {error && <div className="note note--bad">{error}</div>}
      {!data && !error && <div className="note">Загрузка…</div>}

      {data && t && (
        <>
          <section className="stats" aria-label="Итоги периода">
            <div className="stat">
              <span>Выручка</span>
              <b>{som(t.revenue)}</b>
              <Delta now={t.revenue} before={prev?.revenue} />
            </div>
            <div className="stat">
              <span>Прибыль</span>
              <b>≈ {som(t.profit)}</b>
              <Delta now={t.profit} before={prev?.profit} />
            </div>
            <div className="stat">
              <span>Выполнено заказов</span>
              <b>{t.orders}</b>
              <Delta now={t.orders} before={prev?.orders} />
            </div>
            <div className="stat">
              <span>Средний чек</span>
              <b>{som(t.avgCheck)}</b>
              <small>
                Donix ≈ {som(t.costKgs)}
                {t.discount > 0 && ` · скидки ${som(t.discount)}`}
              </small>
            </div>
          </section>

          {buckets.length > 1 && (
            <section className="panel">
              <header className="panel__head">
                <h2>{metric === "revenue" ? "Выручка" : metric === "profit" ? "Прибыль" : "Заказы"} по {buckets[0].key.length === 7 ? "месяцам" : "дням"}</h2>
                <div className="tabs tabs--sm" role="tablist" aria-label="Показатель">
                  {(
                    [
                      ["revenue", "Выручка"],
                      ["profit", "Прибыль"],
                      ["orders", "Заказы"],
                    ] as const
                  ).map(([id, label]) => (
                    <button key={id} role="tab" aria-selected={metric === id} className={`tab ${metric === id ? "tab--active" : ""}`} onClick={() => setMetric(id)}>
                      {label}
                    </button>
                  ))}
                </div>
              </header>
              <Chart buckets={buckets} metric={metric} />
              <small className="panel__note">Прибыль ≈ выручка − себестоимость Donix по текущему курсу (1 $ = {data.kgsPerUsd.toFixed(2)} сом).</small>
            </section>
          )}

          <div className="analytics__grid">
            <section className="panel">
              <header className="panel__head">
                <h2>По играм</h2>
              </header>
              {data.games.length === 0 ? (
                <p className="panel__empty">За этот период выполненных заказов нет.</p>
              ) : (
                <table className="atable">
                  <thead>
                    <tr>
                      <th>Игра</th>
                      <th>Заказов</th>
                      <th>Выручка</th>
                      <th>Прибыль</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.games.map((g) => (
                      <tr key={g.game}>
                        <td>
                          {GAME_TITLES[g.game] ?? g.game}
                          <Share value={g.revenue} total={t.revenue} />
                        </td>
                        <td>{g.orders}</td>
                        <td>{som(g.revenue)}</td>
                        <td>≈ {som(g.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="panel">
              <header className="panel__head">
                <h2>Воронка заказов</h2>
              </header>
              {created === 0 ? (
                <p className="panel__empty">За этот период заказов не создавали.</p>
              ) : (
                <dl className="funnel">
                  <div>
                    <dt>Создано</dt>
                    <dd>{created}</dd>
                  </div>
                  <div>
                    <dt>Выполнено</dt>
                    <dd>
                      {completed} <small>({Math.round((completed / created) * 100)}%)</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Не оплатили / оплата не найдена</dt>
                    <dd>{lost}</dd>
                  </div>
                  <div>
                    <dt>Ошибки и возвраты</dt>
                    <dd>{refunds}</dd>
                  </div>
                  <div>
                    <dt>В работе сейчас</dt>
                    <dd>{created - completed - lost - refunds}</dd>
                  </div>
                </dl>
              )}
              {data.promos.length > 0 && (
                <>
                  <h3 className="panel__sub">Промокоды</h3>
                  <ul className="promo-use">
                    {data.promos.map((p) => (
                      <li key={p.code}>
                        <b className="mono">{p.code}</b>
                        <span>
                          {p.orders} заказ. · скидка {som(p.discount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>

          {data.products.length > 0 && (
            <section className="panel">
              <header className="panel__head">
                <h2>Топ товаров</h2>
              </header>
              <table className="atable">
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Заказов</th>
                    <th>Выручка</th>
                    <th>Прибыль</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((p) => (
                    <tr key={p.sku}>
                      <td>
                        {p.name}
                        <small>{GAME_TITLES[p.game] ?? p.game}</small>
                      </td>
                      <td>{p.orders}</td>
                      <td>{som(p.revenue)}</td>
                      <td>≈ {som(p.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}
    </div>
  );
}
