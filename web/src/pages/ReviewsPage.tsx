import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { findGame, games } from "../data/games";
import { loadPlayerId, loadTelegram } from "../lib/active-order";
import { api, type Review, type ReviewAccess, type ReviewsData } from "../lib/api";
import { formatDate } from "../lib/dates";
import { useI18n } from "../lib/i18n";
import { localizeProductName } from "../lib/product-name";

const PAGE = 12;
type Sort = "new" | "old" | "high" | "low";
const SORTS: Sort[] = ["new", "old", "high", "low"];

/** Пять звёзд: только показ или выбор оценки */
function Stars({ value, size = 18, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  const { t } = useI18n();
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  // звезда = пустой контур + закрашенная часть поверх (для средней оценки 4.6 закрашено 60% пятой звезды)
  const star = (n: number) => {
    const fill = Math.max(0, Math.min(1, shown - (n - 1)));
    const path = <path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.5 1.1 6.3L12 17.3l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="currentColor" />;
    return (
      <span className="star" style={{ width: size, height: size }}>
        <svg className="star__empty" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{path}</svg>
        <span className="star__fill" style={{ width: `${fill * 100}%` }}>
          <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{path}</svg>
        </span>
      </span>
    );
  };
  if (!onChange)
    return (
      <span className="stars" role="img" aria-label={t("rv.stars", { n: value })}>
        {[1, 2, 3, 4, 5].map((n) => <span key={n}>{star(n)}</span>)}
      </span>
    );
  return (
    <span className="stars stars--input" role="radiogroup" aria-label={t("rv.rating")} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={t("rv.stars", { n })} onMouseEnter={() => setHover(n)} onClick={() => onChange(n)}>
          {star(n)}
        </button>
      ))}
    </span>
  );
}

function ReviewCard({ r }: { r: Review }) {
  const { t, locale } = useI18n();
  const game = findGame(r.game);
  return (
    <article className="rv-card">
      <header className="rv-card__head">
        <span className="rv-card__avatar" aria-hidden="true">
          {r.name.trim().charAt(0).toUpperCase()}
          {game && <img src={game.iconUrl} alt="" width={20} height={20} loading="lazy" />}
        </span>
        <span className="rv-card__who">
          <b>{r.name}</b>
          <time dateTime={r.createdAt}>{formatDate(new Date(r.createdAt), locale)}</time>
        </span>
        <span className="rv-card__score">
          <b>{r.rating}</b>/5
        </span>
      </header>
      <Stars value={r.rating} size={16} />
      <p className="rv-card__text">{r.text}</p>
      <footer className="rv-card__foot">
        <span>
          {game?.title ?? r.game} · {localizeProductName(r.productName)}
        </span>
        <span className="rv-card__verified">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          {t("rv.verified")}
        </span>
      </footer>
    </article>
  );
}

/** Форма отзыва: сначала проверяем заказ (номер + Telegram), потом оценка и текст */
function ReviewForm({ onDone }: { onDone: (r: Review) => void }) {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const wanted = (params.get("order") ?? "").toUpperCase();
  const [uid, setUid] = useState(loadPlayerId);
  const [telegram, setTelegram] = useState(loadTelegram);
  const [access, setAccess] = useState<ReviewAccess | null>(null);
  const [orderId, setOrderId] = useState("");
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Review | null>(null);

  const check = async () => {
    setError("");
    setBusy(true);
    try {
      const a = await api.checkReview(telegram.trim(), uid.trim());
      const first = a.orders.find((o) => o.orderId === wanted) ?? a.orders[0]!;
      setAccess(a);
      setOrderId(first.orderId);
      setName((n) => n || first.nickname || "");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!access) return;
    if (!rating) return setError(t("srv.rvRating"));
    setError("");
    setBusy(true);
    try {
      const r = await api.createReview({ orderId, telegram: telegram.trim(), uid: uid.trim(), name: name.trim(), rating, text: text.trim() });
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

  return (
    <form
      className="review-form"
      onSubmit={(e) => {
        e.preventDefault();
        void (access ? send() : check());
      }}
    >
      <h2 id="rv-form-title">{t("rv.write")}</h2>
      {!access ? (
        <>
          <p className="review-form__sub">{t("rv.formSub")}</p>
          <label>
            <span>Telegram</span>
            <input value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="@username" maxLength={40} autoComplete="off" spellCheck={false} autoFocus={!telegram} />
          </label>
          <label>
            <span>{t("rv.uid")}</span>
            <input value={uid} onChange={(e) => setUid(e.target.value)} placeholder={t("rv.uidPh")} maxLength={60} autoComplete="off" spellCheck={false} />
          </label>
          <button type="submit" className="btn btn--primary" disabled={busy || !uid.trim() || telegram.trim().length < 3}>
            {busy ? t("rv.checking") : t("rv.continue")}
          </button>
        </>
      ) : (
        <>
          <div className="review-form__order">
            {game && <img src={game.iconUrl} alt="" width={36} height={36} />}
            <span>
              <b>{game?.title ?? picked?.game}</b>
              <small>
                {picked && localizeProductName(picked.productName)}
              </small>
            </span>
            <button type="button" className="review-form__change" onClick={() => setAccess(null)}>
              {t("rv.change")}
            </button>
          </div>
          {access.orders.length > 1 && (
            <label>
              <span>{t("rv.pick")}</span>
              <select className="review-form__select" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
                {access.orders.map((o) => (
                  <option key={o.orderId} value={o.orderId}>
                    {(findGame(o.game)?.title ?? o.game) + " · " + localizeProductName(o.productName)}
                  </option>
                ))}
              </select>
            </label>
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
  const [formOpen, setFormOpen] = useState(() => params.has("order"));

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
          {games.map((g) => (
            <button key={g.slug} type="button" role="tab" aria-selected={game === g.slug} className={`rv-chip ${game === g.slug ? "is-active" : ""}`} onClick={() => setGame(g.slug)}>
              <img src={g.iconUrl} alt="" width={24} height={24} loading="lazy" />
              {g.title}
              <em>{perGame[g.slug] ?? 0}</em>
            </button>
          ))}
        </div>
        <label className="rv-sort">
          <span className="sr-only">{t("rv.sortLabel")}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {t(`rv.sort.${s}`)}
              </option>
            ))}
          </select>
        </label>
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
