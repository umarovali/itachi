import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { findGame, games } from "../data/games";
import { myOrderIds } from "../lib/active-order";
import { api, type Review, type ReviewAccess, type ReviewsData } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { localizeProductName } from "../lib/product-name";
import ReviewCard, { Stars } from "../components/ReviewCard";
import Select from "../components/Select";
import { useGames } from "../lib/store";

const PAGE = 12;
type Sort = "new" | "old" | "high" | "low";
const SORTS: Sort[] = ["new", "old", "high", "low"];

/** Форма отзыва: сайт сам находит выполненные заказы из этого браузера, покупатель ставит оценку и пишет текст */
function ReviewForm({ onDone }: { onDone: (r: Review) => void }) {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const wanted = (params.get("order") ?? "").toUpperCase();
  const [access, setAccess] = useState<ReviewAccess | null>(null);
  const [orderId, setOrderId] = useState("");
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Review | null>(null);

  useEffect(() => {
    const ids = myOrderIds();
    if (wanted && !ids.includes(wanted)) ids.unshift(wanted);
    if (!ids.length) {
      setAccess({ ok: true, orders: [], pending: 0, reviewed: 0 });
      setLoading(false);
      return;
    }
    api
      .checkReview(ids)
      .then((a) => {
        setAccess(a);
        const first = a.orders.find((o) => o.orderId === wanted) ?? a.orders[0];
        if (first) {
          setOrderId(first.orderId);
          setName((n) => n || first.nickname || "");
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [wanted]);

  const send = async () => {
    if (!orderId) return;
    if (!rating) return setError(t("srv.rvRating"));
    setError("");
    setBusy(true);
    try {
      const r = await api.createReview({ orderId, name: name.trim(), rating, text: text.trim() });
      setDone(r);
      onDone(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="review-form review-form--done" role="status">
        <span className="review-form__check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <p>{t("rv.thanks")}</p>
        <small className="review-form__hint">{t("rv.yourReview")}</small>
        <ReviewCard r={done} />
      </div>
    );

  const picked = access?.orders.find((o) => o.orderId === orderId) ?? access?.orders[0];
  const game = picked ? findGame(picked.game) : undefined;
  // почему нечего оценить: нет заказов, ещё выполняются или отзывы уже оставлены
  const emptyNote = !access ? "" : access.pending > 0 ? t("rv.notYet") : access.reviewed > 0 ? t("srv.rvAllDone") : t("rv.noOrders");

  return (
    <form
      className="review-form"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <h2 id="rv-form-title">{t("rv.write")}</h2>
      {loading ? (
        <p className="review-form__sub">{t("rv.checking")}</p>
      ) : !picked ? (
        !error && <p className="review-form__sub">{emptyNote}</p>
      ) : (
        <>
          <div className="review-form__order">
            {game && <img src={game.iconUrl} alt="" width={36} height={36} />}
            <span>
              <b>{game?.title ?? picked.game}</b>
              <small>{localizeProductName(picked.productName)}</small>
            </span>
          </div>
          {access!.orders.length > 1 && (
            <div className="review-form__field">
              <span>{t("rv.pick")}</span>
              <Select
                block
                value={orderId}
                onChange={setOrderId}
                ariaLabel={t("rv.pick")}
                options={access!.orders.map((o) => ({
                  value: o.orderId,
                  label: (findGame(o.game)?.title ?? o.game) + " · " + localizeProductName(o.productName),
                }))}
              />
            </div>
          )}
          <div className="review-form__rating">
            <span>{t("rv.rating")}</span>
            <Stars value={rating} size={34} onChange={setRating} />
          </div>
          <label>
            <span>{t("rv.name")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={32} autoComplete="nickname" />
          </label>
          <label>
            <span>
              {t("rv.text")} <em>{text.trim().length}/600</em>
            </span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t("rv.textPh")} maxLength={600} rows={4} />
          </label>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? t("rv.sending") : t("rv.send")}
          </button>
        </>
      )}
      {error && (
        <p className="review-form__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Окно с формой отзыва поверх страницы */
function ReviewModal({ onClose, onDone }: { onClose: () => void; onDone: (r: Review) => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return createPortal(
    <div className="rv-modal">
      <div className="rv-modal__backdrop" onClick={onClose} />
      <div className="rv-modal__box" role="dialog" aria-modal="true" aria-labelledby="rv-form-title">
        <button type="button" className="rv-modal__close" onClick={onClose} aria-label={t("rv.close")}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <ReviewForm onDone={onDone} />
      </div>
    </div>,
    document.body,
  );
}

/** Средняя оценка, распределение и доля положительных (4–5 звёзд) для набора отзывов */
function summarize(list: Review[]) {
  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of list) distribution[r.rating]++;
  const count = list.length;
  const sum = list.reduce((s, r) => s + r.rating, 0);
  return {
    count,
    distribution,
    average: count ? Math.round((sum / count) * 10) / 10 : 0,
    positive: count ? Math.round(((distribution[4] + distribution[5]) / count) * 100) : 0,
  };
}

export default function ReviewsPage() {
  const { t, locale } = useI18n();
  const [params] = useSearchParams();
  const [data, setData] = useState<ReviewsData | null>(null);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [game, setGame] = useState("all");
  const [sort, setSort] = useState<Sort>("new");
  // форма открывается сама, если пришли из чека заказа (/reviews?order=…)
  const [formOpen, setFormOpen] = useState(() => params.has("order") || params.has("write"));

  useEffect(() => {
    api.reviews().then(setData).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => setShown(PAGE), [game, sort]);

  // новый отзыв сразу появляется в списке и в оценке
  const addReview = (r: Review) => setData((d) => (d ? { ...d, reviews: [r, ...d.reviews] } : d));

  const all = data?.reviews ?? [];
  const perGame = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of all) m[r.game] = (m[r.game] ?? 0) + 1;
    return m;
  }, [all]);
  const filtered = useMemo(() => {
    const list = game === "all" ? [...all] : all.filter((r) => r.game === game);
    const byDate = (a: Review, b: Review) => b.createdAt.localeCompare(a.createdAt);
    if (sort === "new") list.sort(byDate);
    if (sort === "old") list.sort((a, b) => -byDate(a, b));
    if (sort === "high") list.sort((a, b) => b.rating - a.rating || byDate(a, b));
    if (sort === "low") list.sort((a, b) => a.rating - b.rating || byDate(a, b));
    return list;
  }, [all, game, sort]);
  const stats = useMemo(() => summarize(game === "all" ? all : filtered), [all, filtered, game]);
  const fmtAvg = stats.count ? stats.average.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—";
  const maxCol = Math.max(1, ...Object.values(stats.distribution));
  const available = useGames();
  const chipGames = useMemo(() => games.filter((g) => available.includes(g) || (perGame[g.slug] ?? 0) > 0), [available, perGame]);

  return (
    <div className="reviews-page">
      <section className="rv-hero">
        <div className="rv-ring" style={{ "--rv-pct": `${(stats.average / 5) * 100}%` } as React.CSSProperties}>
          <div className="rv-ring__inner">
            <b>{fmtAvg}</b>
            <small>{t("rv.outOf5")}</small>
          </div>
        </div>

        <div className="rv-hero__copy">
          <span className="eyebrow">{t("rv.eyebrow")}</span>
          <h1>{t("rv.trust")}</h1>
          <p>{t("rv.ctaText")}</p>
          <div className="rv-hero__facts">
            <span>
              <b>{stats.count.toLocaleString(locale)}</b> {t("rv.factCount")}
            </span>
            <span>
              <b>{stats.count ? `${stats.positive}%` : "—"}</b> {t("rv.factPositive")}
            </span>
          </div>
          <button type="button" className="rv-btn" onClick={() => setFormOpen(true)}>
            {t("rv.write")}
          </button>
        </div>

        <ul className="rv-cols" aria-label={t("rv.rating")}>
          {[5, 4, 3, 2, 1].map((n) => (
            <li key={n}>
              <small>{stats.distribution[n]}</small>
              <i>
                <em style={{ height: `${(stats.distribution[n] / maxCol) * 100}%` }} />
              </i>
              <span>{n}★</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="rv-toolbar">
        <div className="rv-chips" role="tablist" aria-label={t("menu.games")}>
          <button type="button" role="tab" aria-selected={game === "all"} className={`rv-chip ${game === "all" ? "is-active" : ""}`} onClick={() => setGame("all")}>
            {t("rv.allGames")}
            <em>{all.length}</em>
          </button>
          {chipGames.map((g) => (
            <button key={g.slug} type="button" role="tab" aria-selected={game === g.slug} className={`rv-chip ${game === g.slug ? "is-active" : ""}`} onClick={() => setGame(g.slug)}>
              <img src={g.iconUrl} alt="" width={24} height={24} loading="lazy" />
              {g.title}
              <em>{perGame[g.slug] ?? 0}</em>
            </button>
          ))}
        </div>
        <div className="rv-sort">
          <Select value={sort} onChange={setSort} ariaLabel={t("rv.sortLabel")} align="end" options={SORTS.map((s) => ({ value: s, label: t(`rv.sort.${s}`) }))} />
        </div>
      </div>

      {error && <div className="rv-note">{error}</div>}
      {!data && !error && <div className="rv-note">{t("common.loading")}</div>}
      {data && filtered.length === 0 && (
        <div className="rv-note rv-note--empty">
          <span className="rv-note__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" />
            </svg>
          </span>
          <p>{all.length === 0 ? t("rv.empty") : t("rv.emptyGame")}</p>
          <button type="button" className="rv-btn" onClick={() => setFormOpen(true)}>
            {t("rv.write")}
          </button>
        </div>
      )}
      {filtered.length > 0 && (
        <section className="rv-list" aria-label={t("nav.reviews")}>
          {filtered.slice(0, shown).map((r) => (
            <ReviewCard key={r.id} r={r} />
          ))}
        </section>
      )}
      {filtered.length > shown && (
        <button type="button" className="rv-more" onClick={() => setShown((s) => s + PAGE)}>
          {t("rv.more")}
        </button>
      )}

      {formOpen && <ReviewModal onClose={() => setFormOpen(false)} onDone={addReview} />}
    </div>
  );
}
