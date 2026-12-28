import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api,
  ApiError,
  GAME_TITLES,
  type AdminProduct,
  type ProductsData,
} from "../api";
import Select from "../components/Select";

const som = (n: number) => `${n.toLocaleString("ru-RU")} сом`;

const pad = (n: number) => String(n).padStart(2, "0");
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const fmtUntil = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
const UNIT_PREVIEW = [100, 500, 1000, 5000];
const digits = (v: string) => v.replace(/\D/g, "").slice(0, 8);

type Filter = "all" | "sale" | string;
type Sort = "cheap" | "expensive";

const TYPE_LABELS: Record<string, string> = {
  diamond: "Алмазы",
  voucher: "Наборы и подписки",
  uc: "UC",
  wow: "WOW Coins",
  robux: "Robux",
  crystal: "Кристаллы",
  gold: "Gold",
  dice: "Dice",
  shard: "Oneiric Shard",
  monochrome: "Монохромы",
  beads: "Echo Beads",
  frost: "Frost Stars",
  goldstar: "Goldstar",
  gc: "GC",
  wgold: "W-Gold",
  zems: "ZEMS",
  coins: "Монеты",
  bp: "BP Coins",
  wallet: "Пополнение кошелька",
  stars: "Telegram Stars",
  premium: "Telegram Premium",
};
const GAME_TYPE_LABELS: Record<string, Record<string, string>> = {
  "lords-mobile": { voucher: "Пропуска" },
};
const typeLabel = (game: string, type: string) =>
  GAME_TYPE_LABELS[game]?.[type] ?? TYPE_LABELS[type] ?? "Другое";
const currentPrice = (p: AdminProduct) =>
  p.saleActive && p.salePriceKgs !== null ? p.salePriceKgs : p.priceKgs;
const SORT_KEY = "admin-products-sort";

interface Group {
  key: string;
  title: string;
  items: AdminProduct[];
}

export default function Products({
  onUnauthorized,
}: {
  onUnauthorized: () => void;
}) {
  const [data, setData] = useState<ProductsData | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [sort, setSortState] = useState<Sort>(() =>
    localStorage.getItem(SORT_KEY) === "expensive" ? "expensive" : "cheap",
  );
  const setSort = (v: Sort) => {
    setSortState(v);
    localStorage.setItem(SORT_KEY, v);
  };
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return onUnauthorized();
      setMsg({ ok: false, text: (e as Error).message });
    },
    [onUnauthorized],
  );

  useEffect(() => {
    api.products().then(setData).catch(fail);
  }, [fail]);

  const games = useMemo(
    () => [...new Set(data?.products.map((p) => p.game) ?? [])],
    [data],
  );
  const saleCount = data?.products.filter((p) => p.saleActive).length ?? 0;

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase();
    return (data?.products ?? []).filter(
      (p) =>
        (filter === "all" ||
          (filter === "sale" ? p.salePriceKgs !== null : p.game === filter)) &&
        (!query || `${p.name} ${p.sku}`.toLowerCase().includes(query)),
    );
  }, [data, filter, q]);

  const groups = useMemo((): Group[] => {
    const map = new Map<string, Group>();
    for (const p of shown) {
      const key =
        filter === "all" || filter === "sale" ? `${p.game}|${p.type}` : p.type;
      const title =
        filter === "all" || filter === "sale"
          ? `${GAME_TITLES[p.game] ?? p.game} · ${typeLabel(p.game, p.type)}`
          : typeLabel(p.game, p.type);
      if (!map.has(key)) map.set(key, { key, title, items: [] });
      map.get(key)!.items.push(p);
    }
    const dir = sort === "cheap" ? 1 : -1;
    for (const g of map.values())
      g.items.sort((a, b) => dir * (currentPrice(a) - currentPrice(b)));
    return [...map.values()];
  }, [shown, filter, sort]);

  const replace = (updated: AdminProduct) =>
    setData((d) =>
      d
        ? {
            ...d,
            products: d.products.map((p) =>
              p.sku === updated.sku ? updated : p,
            ),
          }
        : d,
    );

  return (
    <div className="products-admin">
      <div className="note products-admin__intro">
        Цена Donix в долларах → себестоимость в сомах по курсу{" "}
        {data ? `1 $ = ${data.kgsPerUsd.toFixed(2)} сом` : "…"}. Если «Цена на
        сайте» пустая, работает общая наценка{" "}
        {data ? `${data.markupPercent}%` : "…"}. Акционная цена показывается на
        сайте зачёркнутой старой ценой, товар поднимается наверх.
      </div>

      <div className="toolbar">
        <div className="tabs" role="tablist">
          <button
            type="button"
            className={`tab ${filter === "all" ? "tab--active" : ""}`}
            onClick={() => setFilter("all")}
          >
            Все
          </button>
          <button
            type="button"
            className={`tab ${filter === "sale" ? "tab--active" : ""}`}
            onClick={() => setFilter("sale")}
          >
            🔥 Акции{" "}
            {saleCount > 0 && <span className="tab__badge">{saleCount}</span>}
          </button>
          {games.map((g) => (
            <button
              key={g}
              type="button"
              className={`tab ${filter === g ? "tab--active" : ""}`}
              onClick={() => setFilter(g)}
            >
              {GAME_TITLES[g] ?? g}
            </button>
          ))}
        </div>
        <Select
          value={sort}
          onChange={setSort}
          ariaLabel="Сортировка"
          align="end"
          options={[
            { value: "cheap", label: "Сначала дешёвые" },
            { value: "expensive", label: "Сначала дорогие" },
          ]}
        />
        <input
          className="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Поиск по названию"
        />
      </div>

      {msg && (
        <div className={`note ${msg.ok ? "note--ok" : "note--bad"}`}>
          {msg.text}
        </div>
      )}
      {!data && <div className="note">Загрузка…</div>}
      {data && shown.length === 0 && (
        <div className="note">
          {filter === "sale" ? "Акций пока нет" : "Ничего не найдено"}
        </div>
      )}

      {groups.map((g) => (
        <section key={g.key} className="product-group">
          <h3 className="product-group__title">
            {g.title}
            <span>{g.items.length}</span>
          </h3>
          <div className="product-list">
            {g.items.map((p) => (
              <ProductRow
                key={p.sku}
                product={p}
                onSaved={(u, text) => {
                  replace(u);
                  setMsg({ ok: true, text });
                }}
                onError={fail}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function ProductRow({
  product: p,
  onSaved,
  onError,
}: {
  product: AdminProduct;
  onSaved: (p: AdminProduct, text: string) => void;
  onError: (e: unknown) => void;
}) {
  const [price, setPrice] = useState(
    p.priceOverrideKgs ? String(p.priceOverrideKgs) : "",
  );
  const [sale, setSale] = useState(
    p.salePriceKgs ? String(p.salePriceKgs) : "",
  );
  const [until, setUntil] = useState(toLocalInput(p.saleUntil));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPrice(p.priceOverrideKgs ? String(p.priceOverrideKgs) : "");
    setSale(p.salePriceKgs ? String(p.salePriceKgs) : "");
    setUntil(toLocalInput(p.saleUntil));
  }, [p.priceOverrideKgs, p.salePriceKgs, p.saleUntil]);

  const per = p.unit ? ` за ${p.unit.min} шт.` : "";
  const priceNum = price ? Number(price) : null;
  const saleNum = sale ? Number(sale) : null;
  const regular = priceNum ?? p.autoPriceKgs;
  const effective = saleNum !== null && saleNum < regular ? saleNum : regular;
  const profit = effective - p.costKgs;

  const priceChanged = priceNum !== p.priceOverrideKgs;
  const saleChanged =
    saleNum !== p.salePriceKgs ||
    (saleNum !== null && until !== toLocalInput(p.saleUntil));
  const dirty = priceChanged || saleChanged;
  const expired = p.salePriceKgs !== null && !p.saleActive;

  const save = async () => {
    setBusy(true);
    try {
      let updated = p;
      if (priceChanged) updated = await api.setPrice(p.sku, priceNum);
      if (saleChanged)
        updated = await api.setSale(
          p.sku,
          saleNum,
          saleNum !== null && until ? new Date(until).toISOString() : null,
        );
      onSaved(updated, `${p.name}: сохранено`);
    } catch (e) {
      onError(e);
    } finally {
      setBusy(false);
    }
  };

  const stopSale = async () => {
    setBusy(true);
    try {
      onSaved(await api.setSale(p.sku, null, null), `${p.name}: акция снята`);
    } catch (e) {
      onError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className={`product-row ${p.saleActive ? "product-row--sale" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty) void save();
      }}
    >
      <div className="product-row__name">
        <b>{p.name}</b>
        <small>
          {GAME_TITLES[p.game] ?? p.game} ·{" "}
          <span className="mono">{p.sku}</span>
        </small>
      </div>

      <div className="product-row__cost">
        <span>Donix</span>
        <b>${p.unit ? (p.usd * p.unit.min).toFixed(2) : p.usd.toFixed(2)}</b>
        <small>
          ≈ {som(p.costKgs)}
          {p.unit && ` за ${p.unit.min} шт.`}
        </small>
      </div>

      <label className="product-row__field">
        <span>Цена на сайте{per}, сом</span>
        <input
          value={price}
          onChange={(e) => setPrice(digits(e.target.value))}
          placeholder={String(p.autoPriceKgs)}
          inputMode="numeric"
        />
        <small>
          {priceNum === null
            ? "авто по наценке"
            : `авто было бы ${som(p.autoPriceKgs)}`}{" "}
          ·{" "}
          <span
            className={profit > 0 ? "product-row__profit" : "product-row__loss"}
          >
            {profit > 0 ? "прибыль" : "убыток"} {som(Math.abs(profit))}
          </span>
        </small>
      </label>

      <label className="product-row__field">
        <span>Цена по акции{per}, сом</span>
        <input
          value={sale}
          onChange={(e) => setSale(digits(e.target.value))}
          placeholder="нет акции"
          inputMode="numeric"
        />
        <small>
          {saleNum !== null && saleNum < regular ? (
            `скидка ${som(regular - saleNum)} (−${Math.round(((regular - saleNum) / regular) * 100)}%)`
          ) : saleNum !== null ? (
            <span className="product-row__loss">
              должна быть меньше {som(regular)}
            </span>
          ) : (
            "пусто — без акции"
          )}
        </small>
      </label>

      <label className="product-row__field">
        <span>Акция до</span>
        <input
          type="datetime-local"
          value={until}
          onChange={(e) => setUntil(e.target.value)}
          disabled={!sale}
        />
        <small>пусто — бессрочно</small>
      </label>
      {p.unit && (
        <div className="product-row__unit">
          Покупатель выбирает от {p.unit.min} до {p.unit.max} шт., цена
          считается от цены за {p.unit.min}:{" "}
          {UNIT_PREVIEW.filter((n) => n >= p.unit!.min && n <= p.unit!.max).map(
            (n, i) => {
              const total = Math.ceil((effective / p.unit!.min) * n - 1e-9);
              const gain = total - Math.ceil(p.unit!.costPerUnitKgs * n);
              return (
                <span key={n}>
                  {i > 0 && " · "}
                  {n.toLocaleString("ru-RU")} шт. = <b>{som(total)}</b>{" "}
                  <span
                    className={
                      gain > 0 ? "product-row__profit" : "product-row__loss"
                    }
                  >
                    ({gain > 0 ? "+" : "−"}
                    {Math.abs(gain)})
                  </span>
                </span>
              );
            },
          )}
        </div>
      )}

      <div className="product-row__actions">
        {p.saleActive && (
          <span className="pill pill--warn">
            🔥 {p.saleUntil ? `до ${fmtUntil(p.saleUntil)}` : "акция"}
          </span>
        )}
        {expired && <span className="pill pill--muted">акция закончилась</span>}
        <button
          type="submit"
          className="btn btn--primary btn--sm"
          disabled={busy || !dirty}
        >
          Сохранить
        </button>
        {p.salePriceKgs !== null && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={busy}
            onClick={stopSale}
          >
            Снять акцию
          </button>
        )}
      </div>
    </form>
  );
}
