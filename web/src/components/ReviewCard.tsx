import { useState } from "react";
import { findGame } from "../data/games";
import type { Review } from "../lib/api";
import { formatDate } from "../lib/dates";
import { useI18n } from "../lib/i18n";
import { localizeProductName } from "../lib/product-name";

export function Stars({ value, size = 18, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  const { t } = useI18n();
  const [hover, setHover] = useState(0);
  const shown = hover || value;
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

export default function ReviewCard({ r }: { r: Review }) {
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
