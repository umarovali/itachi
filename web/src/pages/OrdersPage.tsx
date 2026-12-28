import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrow } from "../components/Icons";
import { fieldText, findGame } from "../data/games";
import { cachedOrders, cacheOrders, loadActiveOrder, myOrderIds } from "../lib/active-order";
import { api, type Order, type OrderStatus } from "../lib/api";
import { PAY_CURRENCY, formatMoney } from "../lib/currency";
import { formatDate } from "../lib/dates";
import { useI18n } from "../lib/i18n";
import { localizeProductName } from "../lib/product-name";

type Filter = "all" | "active" | "done" | "cancelled";

const GROUP: Record<OrderStatus, Exclude<Filter, "all">> = {
  awaiting_payment: "active",
  payment_check: "active",
  processing: "active",
  problem: "active",
  completed: "done",
  refunded: "cancelled",
  rejected: "cancelled",
  expired: "cancelled",
};

const TONE: Record<OrderStatus, "ok" | "wait" | "pay" | "bad"> = {
  awaiting_payment: "pay",
  payment_check: "wait",
  processing: "wait",
  problem: "wait",
  completed: "ok",
  refunded: "bad",
  rejected: "bad",
  expired: "bad",
};

const FILTERS: Filter[] = ["all", "active", "done", "cancelled"];
const POLL_MS = 10_000;

const byNewest = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt);

async function fetchOrders(ids: string[]): Promise<Order[]> {
  const results = await Promise.allSettled(ids.map((id) => api.getOrder(id)));
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}

function OrderRow({ order }: { order: Order }) {
  const { t, locale } = useI18n();
  const game = findGame(order.game);
  const player = (game?.fields ?? []).map((f) => fieldText(f, order.fields[f.key])).filter(Boolean).join(" · ");
  const tone = TONE[order.status];
  const resumable = order.status === "awaiting_payment" && loadActiveOrder(order.game) === order.id;

  return (
    <article className={`my-order my-order--${tone}`}>
      <Link className="my-order__main" to={`/order/${order.id}`}>
        {game ? <img className="my-order__icon" src={game.iconUrl} alt="" width={52} height={52} loading="lazy" /> : <span className="my-order__icon" />}
        <span className="my-order__info">
          <b>{localizeProductName(order.productName)}</b>
          <span className="my-order__sub">
            {game?.title ?? order.game}
            {player && <> · <span className="my-order__mono">{player}</span></>}
            {order.nickname && <> · {order.nickname}</>}
          </span>
          <span className="my-order__meta">
            <span className="my-order__mono">#{order.id}</span>
            <time dateTime={order.createdAt}>{formatDate(new Date(order.createdAt), locale, true)}</time>
          </span>
        </span>
        <span className="my-order__side">
          <b className="my-order__amount">{formatMoney(order.amount, PAY_CURRENCY)}</b>
          <span className={`my-order__status my-order__status--${tone}`}>
            {tone === "wait" && <i className="my-order__pulse" aria-hidden="true" />}
            {t(`os.${order.status}`)}
          </span>
        </span>
      </Link>

      {(resumable || order.status === "completed") && (
        <div className="my-order__actions">
          {resumable && (
            <Link className="my-order__btn my-order__btn--primary" to={`/${order.game}`}>
              {t("orders.pay")} <IconArrow size={16} />
            </Link>
          )}
          {order.status === "completed" && (
            <>
              <Link className="my-order__btn" to={`/reviews?order=${order.id}`}>
                ★ {t("rv.write")}
              </Link>
              <Link className="my-order__btn my-order__btn--primary" to={`/${order.game}`}>
                {t("orders.again")} <IconArrow size={16} />
              </Link>
            </>
          )}
        </div>
      )}
    </article>
  );
}

export default function OrdersPage() {
  const { t, locale } = useI18n();
  const [orders, setOrders] = useState<Order[]>(() => cachedOrders().sort(byNewest));
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");

  const merge = (fresh: Order[]) => {
    if (!fresh.length) return;
    cacheOrders(fresh);
    setOrders((prev) => {
      const map = new Map(prev.map((o) => [o.id, o]));
      for (const o of fresh) map.set(o.id, o);
      return [...map.values()].sort(byNewest);
    });
  };

  useEffect(() => {
    let alive = true;
    fetchOrders(myOrderIds())
      .then((fresh) => alive && merge(fresh))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const pendingIds = orders.filter((o) => GROUP[o.status] === "active").map((o) => o.id).join(",");
  useEffect(() => {
    if (!pendingIds) return;
    const timer = setInterval(() => {
      fetchOrders(pendingIds.split(",")).then(merge);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pendingIds]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: orders.length, active: 0, done: 0, cancelled: 0 };
    for (const o of orders) c[GROUP[o.status]]++;
    return c;
  }, [orders]);
  const spent = useMemo(() => orders.filter((o) => o.status === "completed").reduce((s, o) => s + o.amount, 0), [orders]);
  const shown = filter === "all" ? orders : orders.filter((o) => GROUP[o.status] === filter);

  return (
    <div className="orders-page">
      <section className="orders-hero">
        <div>
          <span className="eyebrow">{t("orders.eyebrow")}</span>
          <h1>{t("orders.title")}</h1>
          <p>{t("orders.sub")}</p>
        </div>
        {orders.length > 0 && (
          <div className="orders-hero__stats">
            <span>
              <b>{counts.all.toLocaleString(locale)}</b>
              {t("orders.statTotal")}
            </span>
            <span>
              <b>{counts.done.toLocaleString(locale)}</b>
              {t("orders.statDone")}
            </span>
            <span>
              <b>{formatMoney(spent, PAY_CURRENCY)}</b>
              {t("orders.statSpent")}
            </span>
          </div>
        )}
      </section>

      {orders.length > 0 && (
        <div className="orders-filters" role="tablist" aria-label={t("orders.title")}>
          {FILTERS.map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} className={`rv-chip ${filter === f ? "is-active" : ""}`} onClick={() => setFilter(f)}>
              {t(`orders.filter.${f}`)}
              <em>{counts[f]}</em>
            </button>
          ))}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="orders-empty">
          <span className="orders-empty__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" />
              <path d="M9 7h6M9 11h6M9 15h4" />
            </svg>
          </span>
          <p>{loading && myOrderIds().length ? t("orders.loading") : t("orders.empty")}</p>
          {!(loading && myOrderIds().length) && (
            <>
              <small>{t("orders.emptyText")}</small>
              <Link className="rv-btn" to="/#games">
                {t("orders.toCatalog")}
              </Link>
            </>
          )}
        </div>
      ) : shown.length === 0 ? (
        <div className="orders-empty orders-empty--small">
          <p>{t("orders.emptyFilter")}</p>
        </div>
      ) : (
        <div className="orders-list">
          {shown.map((o) => (
            <OrderRow key={o.id} order={o} />
          ))}
        </div>
      )}
    </div>
  );
}
