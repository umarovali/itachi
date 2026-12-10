import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { findGame } from "../data/games";
import { api, type Review, type ReviewsData } from "../lib/api";
import { formatDate } from "../lib/dates";
import { useI18n } from "../lib/i18n";
import { localizeProductName } from "../lib/product-name";
import { IconArrow } from "./Icons";
import { Stars } from "./ReviewCard";

const TOP = 10;
const INTERVAL = 3000;
const SWIPE = 40;

function topReviews(list: Review[]) {
  return [...list]
    .filter((r) => r.text.trim())
    .sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt))
    .slice(0, TOP);
}

export default function HomeReviews() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<ReviewsData | null>(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    api.reviews().then(setData).catch(() => setFailed(true));
  }, []);

  const slides = topReviews(data?.reviews ?? []);
  const total = slides.length;

  useEffect(() => {
    if (total < 2 || paused) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % total), INTERVAL);
    return () => window.clearTimeout(id);
  }, [index, total, paused]);

  if (failed) return null;

  const count = data?.count ?? 0;
  const average = data?.average ?? 0;
  const dist = (n: number) => Number(data?.distribution[n] ?? 0);
  const avgText = count ? average.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—";

  const go = (i: number) => setIndex(((i % total) + total) % total);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (total < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    swiped.current = false;
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (!swiped.current && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
      swiped.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (swiped.current) setDrag(dx);
  };
  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    start.current = null;
    if (swiped.current && Math.abs(drag) > SWIPE) go(index + (drag < 0 ? 1 : -1));
    setDrag(0);
  };

  return (
    <section className="home-rv" aria-labelledby="home-rv-title">
      <div className="home-rv__head">
        <h2 id="home-rv-title">{t("home.rv.title")}</h2>
        <Link className="home-rv__all" to="/reviews">
          {t("home.rv.all")} <IconArrow size={16} />
        </Link>
      </div>

      <div className={`home-rv__panel ${data ? "" : "home-rv__panel--loading"}`}>
        <Link className="home-rv__rating" to="/reviews" aria-label={t("home.rv.all")}>
          <div className="home-rv__score">
            <b>{avgText}</b>
            <Stars value={average} size={16} />
            <small>
              {count.toLocaleString(locale)} {t("rv.factCount")}
            </small>
          </div>
          <ul className="home-rv__bars" aria-label={t("rv.rating")}>
            {[5, 4, 3, 2, 1].map((n) => (
              <li key={n}>
                <span>{n}★</span>
                <i>
                  <em style={{ width: `${count ? (dist(n) / count) * 100 : 0}%` }} />
                </i>
              </li>
            ))}
          </ul>
        </Link>

        {total ? (
          <div
            className="home-rv__slider"
            role="region"
            aria-roledescription="carousel"
            aria-label={t("home.rv.title")}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <div
              className={`home-rv__viewport ${drag ? "is-dragging" : ""}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onClickCapture={(e) => {
                if (swiped.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  swiped.current = false;
                }
              }}
            >
              <div className="home-rv__track" style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}>
                {slides.map((r, i) => {
                  const game = findGame(r.game);
                  return (
                    <Link
                      key={r.id}
                      className="home-rv__latest"
                      to="/reviews"
                      draggable={false}
                      tabIndex={i === index ? 0 : -1}
                      aria-hidden={i !== index}
                      aria-roledescription="slide"
                      aria-label={`${i + 1} / ${total}`}
                    >
                      <span className="home-rv__who">
                        {game ? <img src={game.iconUrl} alt="" width={40} height={40} loading="lazy" draggable={false} /> : <span className="home-rv__letter">{r.name.trim().charAt(0).toUpperCase()}</span>}
                        <span>
                          <b>{r.name}</b>
                          <span className="home-rv__meta">
                            <Stars value={r.rating} size={13} />
                            <time dateTime={r.createdAt}>{formatDate(new Date(r.createdAt), locale)}</time>
                          </span>
                        </span>
                      </span>
                      <p>{r.text}</p>
                      <small className="home-rv__product">
                        {game?.title ?? r.game} · {localizeProductName(r.productName)}
                      </small>
                    </Link>
                  );
                })}
              </div>
            </div>

            {total > 1 && (
              <div className="home-rv__nav">
                <button type="button" className="home-rv__arrow home-rv__arrow--prev" aria-label={t("home.rv.prev")} onClick={() => go(index - 1)}>
                  <IconArrow size={16} />
                </button>
                <div className="home-rv__dots">
                  {slides.map((r, i) => (
                    <button
                      key={r.id}
                      type="button"
                      className={i === index ? "is-active" : ""}
                      aria-label={`${i + 1} / ${total}`}
                      aria-current={i === index}
                      onClick={() => go(i)}
                    />
                  ))}
                </div>
                <button type="button" className="home-rv__arrow" aria-label={t("home.rv.next")} onClick={() => go(index + 1)}>
                  <IconArrow size={16} />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="home-rv__latest home-rv__latest--empty">
            <p>{data ? t("rv.empty") : t("home.rv.loading")}</p>
            {data && (
              <Link className="home-rv__first" to="/reviews?write">
                {t("rv.write")}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
