import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type AdminReview } from "../api";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default function Reviews({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [list, setList] = useState<AdminReview[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return onUnauthorized();
      setMsg((e as Error).message);
    },
    [onUnauthorized],
  );

  const load = useCallback(() => api.reviews().then(setList).catch(fail), [fail]);
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMsg("");
    try {
      await fn();
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const visible = list?.filter((r) => !r.hidden) ?? [];
  const avg = visible.length ? (visible.reduce((s, r) => s + r.rating, 0) / visible.length).toFixed(1) : "—";

  return (
    <div className="promos">
      <h2>
        Отзывы {list && <small className="reviews-admin__meta">· на сайте {visible.length}, средняя оценка {avg}</small>}
      </h2>
      {msg && <div className="note note--bad">{msg}</div>}
      <section className="promo-list" aria-label="Отзывы">
        {list === null && <div className="note">Загрузка…</div>}
        {list?.length === 0 && <div className="note">Отзывов пока нет</div>}
        {list?.map((r) => (
          <div key={r.id} className={`promo-row reviews-admin__row ${r.hidden ? "promo-row--off" : ""}`}>
            <span className="reviews-admin__stars">{stars(r.rating)}</span>
            <b>{r.name}</b>
            <span className="mono">#{r.orderId}</span>
            <span className="promo-row__uses">
              {r.game} · {r.productName} · {new Date(r.createdAt).toLocaleString("ru-RU")}
            </span>
            <span className={`pill ${r.hidden ? "pill--muted" : "pill--ok"}`}>{r.hidden ? "скрыт" : "на сайте"}</span>
            <p className="reviews-admin__text">{r.text}</p>
            <div className="promo-row__actions">
              <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => run(() => api.setReviewHidden(r.id, !r.hidden))}>
                {r.hidden ? "Показать" : "Скрыть"}
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                disabled={busy}
                onClick={() => window.confirm(`Удалить отзыв «${r.name}» навсегда?`) && run(() => api.deleteReview(r.id))}
              >
                Удалить
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
