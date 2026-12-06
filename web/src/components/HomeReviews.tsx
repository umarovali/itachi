import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { findGame } from "../data/games";
import { api, type ReviewsData } from "../lib/api";
import { formatDate } from "../lib/dates";
import { useI18n } from "../lib/i18n";
import { localizeProductName } from "../lib/product-name";
import { IconArrow } from "./Icons";
import { Stars } from "./ReviewCard";

export default function HomeReviews() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<ReviewsData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.reviews().then(setData).catch(() => setFailed(true));
  }, []);

  if (failed) return null;

  const count = data?.count ?? 0;
  const average = data?.average ?? 0;
  const dist = (n: number) => Number(data?.distribution[n] ?? 0);
  const latest = [...(data?.reviews ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const game = latest ? findGame(latest.game) : undefined;
  const avgText = count ? average.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—";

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

        {latest ? (
          <Link className="home-rv__latest" to="/reviews">
            <span className="home-rv__who">
              {game ? <img src={game.iconUrl} alt="" width={40} height={40} loading="lazy" /> : <span className="home-rv__letter">{latest.name.trim().charAt(0).toUpperCase()}</span>}
              <span>
                <b>{latest.name}</b>
                <span className="home-rv__meta">
                  <Stars value={latest.rating} size={13} />
                  <time dateTime={latest.createdAt}>{formatDate(new Date(latest.createdAt), locale)}</time>
                </span>
              </span>
            </span>
            <p>{latest.text}</p>
            <small className="home-rv__product">
              {game?.title ?? latest.game} · {localizeProductName(latest.productName)}
            </small>
          </Link>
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
