import { GemCluster, IconCoin, IconFire, IconGrid, IconSparkle, IconStar, IconTicket, IconTypeGem } from "./Icons";
import { WinterHero } from "./Winter";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from "react";
import type { Game } from "../data/games";
import { clearActiveOrder, loadActiveOrder, rememberOrder, saveActiveOrder } from "../lib/active-order";
import { api, type Order, type Product } from "../lib/api";
import { PAY_CURRENCY } from "../lib/currency";
import { trText, useI18n } from "../lib/i18n";
import { makeProductArt } from "../lib/product-art";
import { localizeProductName } from "../lib/product-name";
import { onSale, useStore } from "../lib/store";
import HeroScene from "./HeroScene";
import OrderReceipt from "./OrderReceipt";
import PaymentOptions, { defaultPay, payMethodId, type ForeignCountry, type PayTab } from "./PaymentOptions";
import ProductCard from "./ProductCard";
import Select from "./Select";
import Stepper from "./Stepper";

// иконка кнопки фильтра по типу товара
const TYPE_ICON: Record<string, (p: { size?: number }) => ReactElement> = {
  diamond: IconTypeGem,
  voucher: IconTicket,
  uc: IconCoin,
  wow: IconCoin,
  robux: IconCoin,
  gold: IconCoin,
  goldstar: IconStar,
  frost: IconStar,
  shard: IconSparkle,
  monochrome: IconSparkle,
  beads: IconCoin,
  coins: IconCoin,
  bp: IconTicket,
  gc: IconCoin,
  wgold: IconCoin,
  zems: IconTypeGem,
  dice: IconGrid,
  crystal: IconSparkle,
  sale: IconFire,
  stars: IconStar,
  premium: IconStar,
  wallet: IconCoin,
};

type Group = readonly [string, string, Product[]];
const QTY_PRESETS = [50, 100, 250, 500, 1000, 2500, 5000];
const QTY_DEFAULT = 100;
const QTY_STEP = 50;
const CHECK_DELAY_MS = 700;
const clampQty = (u: NonNullable<Product["unit"]>, n: number) => Math.min(u.max, Math.max(u.min, Math.round(n)));
const unitTotal = (u: NonNullable<Product["unit"]>, n: number) => Math.max(1, Math.ceil(u.priceKgs * n - 1e-9));
const saleFirst = (items: Product[]) => [...items].sort((a, b) => Number(onSale(b)) - Number(onSale(a)));


function useCountdown(until: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, new Date(until).getTime() - now);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return { expired: left === 0, text: `${m}:${String(s).padStart(2, "0")}` };
}

type CatalogSort = "cheap" | "expensive" | "popular";

type Validation = { state: "idle" } | { state: "checking" } | { state: "ok"; nickname: string; key: string } | { state: "error"; message: string; key: string };

export default function GameStore({ game }: { game: Game }) {
  const { catalog, catalogError, currency, priceOf, display } = useStore();
  const { t, lang, locale } = useI18n();

  const gameProducts = useMemo(() => catalog?.products.filter((p) => p.game === game.slug) ?? [], [catalog, game.slug]);
  // группы товаров по типу: [тип, заголовок, товары]
  const groups = useMemo((): Group[] => {
    const map = new Map<string, Product[]>();
    for (const p of gameProducts) {
      if (!map.has(p.type)) map.set(p.type, []);
      map.get(p.type)!.push(p);
    }
    // внутри группы — от дешёвого к дорогому; порядок групп — как в groupLabels
    const order = Object.keys(game.groupLabels);
    const rank = (type: string) => (order.includes(type) ? order.indexOf(type) : order.length);
    return [...map.entries()].sort(([a], [b]) => rank(a) - rank(b)).map(([type, items]) => [type, trText(game.groupLabels[type] ?? "Товары"), [...items].sort((x, y) => x.priceKgs - y.priceKgs)] as const);
  }, [gameProducts, game.groupLabels, lang]);
  const saleItems = useMemo(() => gameProducts.filter(onSale).sort((x, y) => x.priceKgs - y.priceKgs), [gameProducts]);

  // сортировка: от дешёвого (по умолчанию), от дорогого, популярные (больше всего покупок — первым)
  const [sort, setSort] = useState<CatalogSort>("cheap");
  const [sold, setSold] = useState<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    api
      .popular()
      .then((d) => alive && setSold(d))
      .catch(() => {}); // нет данных — популярные идут по цене
    return () => {
      alive = false;
    };
  }, []);

  // фильтр каталога: "all" или тип товара
  const [filter, setFilter] = useState("all");
  useEffect(() => setFilter("all"), [game.slug]);
  const filteredGroups = useMemo((): Group[] => {
    const saleGroup: Group = ["sale", t("filter.sale"), saleItems];
    if (filter === "sale") return saleItems.length ? [saleGroup] : groups;
    if (filter !== "all") return groups.filter(([type]) => type === filter).map(([type, title, items]) => [type, title, saleFirst(items)] as const);
    const rest = groups.map(([type, title, items]) => [type, title, items.filter((p) => !onSale(p))] as const).filter(([, , items]) => items.length > 0);
    return saleItems.length ? [saleGroup, ...rest] : rest;
  }, [groups, saleItems, filter, t]);
  const shownGroups = useMemo((): Group[] => {
    if (sort === "cheap") return filteredGroups;
    if (sort === "expensive") return filteredGroups.map(([type, title, items]) => [type, title, saleFirst([...items].reverse())] as const);
    // популярные: один общий список, самый покупаемый — первым; при равенстве дешевле — раньше
    const all = filteredGroups.flatMap(([, , items]) => items);
    all.sort((a, b) => Number(onSale(b)) - Number(onSale(a)) || (sold[b.sku] ?? 0) - (sold[a.sku] ?? 0) || a.priceKgs - b.priceKgs);
    return [["popular", t("sort.popularTitle"), all] as const];
  }, [filteredGroups, sort, sold, t]);

  const artOf = useMemo(() => makeProductArt(game.slug, gameProducts), [game.slug, gameProducts, lang]); // lang: подписи на плитках

  const [selected, setSelected] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(QTY_DEFAULT);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [promoCode, setPromoCode] = useState("");
  const [promo, setPromo] = useState<{ code: string; percent: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [validation, setValidation] = useState<Validation>({ state: "idle" });
  const [step, setStep] = useState(1);
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const countdown = useCountdown(step === 2 ? order?.expiresAt : undefined);

  useEffect(() => {
    resetForm();
    const savedId = loadActiveOrder(game.slug);
    if (!savedId) return;
    let alive = true;
    api
      .getOrder(savedId)
      .then((o) => {
        if (!alive) return;
        if (o.status === "awaiting_payment" && new Date(o.expiresAt).getTime() > Date.now()) {
          setOrder(o);
          setStep(2);
        } else if (o.status !== "expired") {
          setOrder(o);
          setStep(3);
        } else clearActiveOrder();
      })
      .catch(() => clearActiveOrder());
    return () => {
      alive = false;
    };
  }, [game.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const fieldsKey = game.fields.map((f) => (fields[f.key] ?? "").trim()).join("|");
  const fieldsFilled = game.fields.every((f) => (fields[f.key] ?? "").trim());
  const validated = validation.state === "ok" && validation.key === fieldsKey;

  const unit = selected?.unit;
  const qtyValid = !unit || (Number.isInteger(quantity) && quantity >= unit.min && quantity <= unit.max);
  const basePrice = selected ? (unit ? (priceOf(selected) === null ? null : unitTotal(unit, qtyValid ? quantity : clampQty(unit, quantity))) : priceOf(selected)) : null;
  const listPrice =
    selected && basePrice !== null && onSale(selected)
      ? unit?.oldPriceKgs
        ? unitTotal({ ...unit, priceKgs: unit.oldPriceKgs }, qtyValid ? quantity : clampQty(unit, quantity))
        : selected.oldPriceKgs!
      : basePrice;
  const finalPrice = basePrice !== null ? Math.round(basePrice * (1 - (promo?.percent ?? 0) / 100)) : null;

  const updateField = (key: string, value: string) => setFields((prev) => ({ ...prev, [key]: value }));

  const checkSku = useRef<string>();
  checkSku.current = (selected ?? gameProducts[0])?.sku;
  const catalogReady = gameProducts.length > 0;
  const [checkAttempt, setCheckAttempt] = useState(0);

  useEffect(() => {
    setValidation({ state: "idle" });
    if (step !== 1 || !fieldsFilled || !catalogReady) return;
    let alive = true;
    const timer = setTimeout(async () => {
      if (!checkSku.current) return;
      setValidation({ state: "checking" });
      let next: Validation;
      try {
        const res = await api.validatePlayer(game.slug, checkSku.current, fields);
        next =
          res.ok
            ? { state: "ok", nickname: res.nickname ?? "", key: fieldsKey }
            : { state: "error", message: res.error ?? t("err.idNotFound"), key: fieldsKey };
      } catch (e) {
        next = { state: "error", message: (e as Error).message || t("err.checkFailed"), key: fieldsKey };
      }
      if (!alive) return;
      setValidation(next);
      if (next.state === "ok") setStatus("");
    }, CHECK_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [game.slug, fieldsKey, fieldsFilled, catalogReady, step, checkAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    setPromoMsg(t("checking"));
    const res = await api.checkPromo(code).catch((e: Error) => ({ ok: false, error: e.message, discountPercent: 0 }));
    if (res.ok && res.discountPercent) {
      setPromo({ code, percent: res.discountPercent });
      setPromoMsg(t("promo.ok", { p: res.discountPercent }));
    } else {
      setPromo(null);
      setPromoMsg(res.error ?? t("promo.fail"));
    }
  };

  const accountText = (values: Record<string, string>) =>
    game.fields.map((f) => trText(f.options?.find((o) => o.value === values[f.key])?.label ?? values[f.key] ?? "")).join(" · ");

  const goToPayment = async () => {
    if (!selected) return setStatus(t("err.selectItem"));
    if (unit && !qtyValid) return setStatus(t("qty.invalid", { min: unit.min, max: unit.max }));
    if (!fieldsFilled) return setStatus(t("err.fillPlayer"));
    if (!validated) return setStatus(validation.state === "error" ? validation.message : t("err.waitCheck"));
    setStatus("");
    setBusy(true);
    try {
      const created = await api.createOrder({
        game: game.slug,
        sku: selected.sku,
        fields,
        displayCurrency: currency,
        promoCode: promo?.code,
        quantity: unit ? quantity : undefined,
      });
      setOrder(created);
      saveActiveOrder(game.slug, created.id);
      rememberOrder(created.id);
      setStep(2);
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // способ оплаты: Кыргызстан (QR), другие страны (карта Visa), Россия (по номеру телефона)
  const [payTab, setPayTab] = useState<PayTab>(() => defaultPay(currency).tab);
  const [payCountry, setPayCountry] = useState<ForeignCountry>(() => defaultPay(currency).country);

  const confirmPaid = async () => {
    if (!order) return;
    setStatus("");
    setBusy(true);
    try {
      setOrder(await api.markPaid(order.id, payMethodId(payTab, payCountry)));
      setStep(3);
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancelOrder = async () => {
    if (order) await api.cancelOrder(order.id).catch(() => {});
    reset();
  };

  function reset() {
    clearActiveOrder();
    resetForm();
  }

  function resetForm() {
    setSelected(null);
    setQuantity(QTY_DEFAULT);
    setFields({});
    setPromoCode("");
    setPromo(null);
    setPromoMsg("");
    setValidation({ state: "idle" });
    setStep(1);
    setOrder(null);
    setStatus("");
  }

  const foreign = currency !== PAY_CURRENCY;

  return (
    <div className={`game-store game-store--${game.accent}`}>
      <section className={`game-store__hero${game.noCover ? "" : " game-store__hero--scene"}`}>
        {!game.noCover && <HeroScene key={game.slug} slug={game.slug} />}
        <div className="game-store__copy">
          <span className="eyebrow">FaaPay / {game.shortTitle}</span>
          <h1>
            {t("gs.title").split("{game}").flatMap((part, i) => (i === 0 ? [part] : [<span key={i}>{game.title}</span>, part]))}
          </h1>
          <p>{trText(game.description)} {t("gs.desc")}</p>
        </div>
        {game.noCover && <><GemCluster /><WinterHero /></>}
      </section>

      <section className="game-store__catalog">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t("nav.catalog")}</span>
            <h2>{t("catalog.pick")}</h2>
          </div>
          {groups.length > 0 && (
            <div className="catalog-sort">
              <span className="catalog-sort__label">{t("sort.label")}</span>
              <Select
                value={sort}
                onChange={setSort}
                ariaLabel={t("sort.label")}
                align="end"
                options={[
                  { value: "cheap", label: t("sort.cheap") },
                  { value: "expensive", label: t("sort.expensive") },
                  { value: "popular", label: t("sort.popular") },
                ]}
              />
            </div>
          )}
        </div>
        {catalogError && <div className="status status--warn">{t("catalog.error")}</div>}
        {!catalog && !catalogError && <div className="status">{t("catalog.loading")}</div>}
        {groups.length > 0 && (
          <div className="type-filter" role="radiogroup" aria-label={t("filter.aria")}>
            {[
              ["all", t("filter.all"), gameProducts.length] as const,
              ...(saleItems.length ? [["sale", t("filter.sale"), saleItems.length] as const] : []),
              ...groups.map(([type, title, items]) => [type, title, items.length] as const),
            ].map(
              ([type, title, count]) => {
                const Icon = type === "all" ? IconGrid : TYPE_ICON[type] ?? IconGrid;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={filter === type}
                    className={`type-filter__chip ${filter === type ? "type-filter__chip--active" : ""} ${type === "sale" ? "type-filter__chip--sale" : ""}`}
                    onClick={() => setFilter(type)}
                  >
                    <span className="type-filter__icon"><Icon size={16} /></span>
                    {title}
                    <span className="type-filter__count">{count}</span>
                  </button>
                );
              },
            )}
          </div>
        )}
        {shownGroups.map(([type, title, items]) => (
          <div className={`game-store__group ${type === "sale" ? "game-store__group--sale" : ""}`} key={type}>
            <h3>
              {type === "sale" && <IconFire size={20} />}
              {title}
            </h3>
            <div className="game-store__grid">
              {items.map((product) => (
                <ProductCard
                  key={product.sku}
                  product={product}
                  active={selected?.sku === product.sku}
                  art={artOf(product)}
                  onSelect={(p) => {
                    if (step !== 1) return;
                    // повторный клик по выбранному товару снимает выбор
                    setSelected((prev) => (prev?.sku === p.sku ? null : p));
                    if (p.unit) setQuantity((q) => clampQty(p.unit!, q));
                    setStatus("");
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="game-store__order" id="checkout">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t("checkout.eyebrow")}</span>
            <h2>{t("checkout.title")}</h2>
          </div>
        </div>
        <Stepper current={step} />

        {step === 1 && (
          <>
            <div className="order-summary">
              {selected ? (
                <>
                  <strong>
                    {unit ? `${qtyValid ? quantity.toLocaleString(locale) : "…"} ` : ""}
                    {localizeProductName(selected.name)}
                  </strong>
                  <span>
                    {listPrice === null || finalPrice === null ? "…" : listPrice !== finalPrice ? (
                      <>
                        <s>{display(listPrice)}</s> <b>{display(finalPrice)}</b>
                      </>
                    ) : (
                      display(finalPrice)
                    )}
                  </span>
                </>
              ) : (
                <span>{t("none")}</span>
              )}
            </div>

            <div className="order-form">
              {unit && selected && (
                <div className="qty-picker">
                  <div className="qty-picker__box">
                    <div className="qty-picker__head">
                      <span>{t("qty.receive")}</span>
                      <span>{localizeProductName(selected.name)}</span>
                    </div>
                    <div className="qty-picker__value">
                      <input
                        className="qty-picker__input"
                        type="number"
                        inputMode="numeric"
                        min={unit.min}
                        max={unit.max}
                        aria-label={t("qty.invalid", { min: unit.min, max: unit.max })}
                        value={Number.isFinite(quantity) ? quantity : ""}
                        onChange={(e) => setQuantity(e.target.value === "" ? NaN : Math.floor(Number(e.target.value)))}
                        onBlur={() => setQuantity((q) => clampQty(unit, Number.isFinite(q) ? q : unit.min))}
                        style={{ width: `${Math.max(2, String(Number.isFinite(quantity) ? quantity : "").length) + 0.5}ch` }}
                      />
                      {selected.type === "stars" && <span className="qty-picker__star" aria-hidden="true">★</span>}
                    </div>
                    <div className="qty-picker__row">
                      <button type="button" className="qty-picker__step" aria-label="−" onClick={() => setQuantity((q) => clampQty(unit, (Number.isFinite(q) ? q : unit.min) - QTY_STEP))}>
                        −
                      </button>
                      <input
                        className="qty-picker__range"
                        type="range"
                        min={unit.min}
                        max={unit.max}
                        step={QTY_STEP}
                        value={Number.isFinite(quantity) ? clampQty(unit, quantity) : unit.min}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        style={{ "--fill": `${(((Number.isFinite(quantity) ? clampQty(unit, quantity) : unit.min) - unit.min) / (unit.max - unit.min)) * 100}%` } as CSSProperties}
                      />
                      <button type="button" className="qty-picker__step" aria-label="+" onClick={() => setQuantity((q) => clampQty(unit, (Number.isFinite(q) ? q : unit.min) + QTY_STEP))}>
                        +
                      </button>
                    </div>
                  </div>
                  <div className="qty-picker__presets">
                    {QTY_PRESETS.filter((n) => n >= unit.min && n <= unit.max).map((n) => (
                      <button key={n} type="button" className={`qty-picker__preset ${quantity === n ? "qty-picker__preset--active" : ""}`} onClick={() => setQuantity(n)}>
                        {n.toLocaleString(locale)}
                        {selected.type === "stars" && <span className="qty-picker__preset-star">★</span>}
                      </button>
                    ))}
                  </div>
                  <div className="qty-picker__total">
                    <span>{t("qty.total")}</span>
                    <b>
                      {listPrice !== null && finalPrice !== null && listPrice !== finalPrice && <s className="qty-picker__old">{display(listPrice)}</s>}
                      {finalPrice === null ? "…" : display(finalPrice)}
                    </b>
                  </div>
                  {selected.type === "stars" && <p className="qty-picker__hint">{t("qty.hint.stars")}</p>}
                </div>
              )}
              {game.fields.map((field) => field.options ? (
                <div className="field-options" key={field.key} role="radiogroup" aria-label={trText(field.label)}>
                  <span className="field-options__label">{trText(field.label)}</span>
                  <div className="field-options__list">
                    {field.options.map((o) => (
                      <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={fields[field.key] === o.value}
                        className={`field-options__item ${fields[field.key] === o.value ? "field-options__item--active" : ""}`}
                        onClick={() => updateField(field.key, o.value)}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <label key={field.key}>
                  <span>{trText(field.label)}</span>
                  <input
                    value={fields[field.key] ?? ""}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    placeholder={trText(field.placeholder)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
              ))}

              <div className="player-check" role="status" aria-live="polite">
                {validation.state === "idle" && <span className="player-check__hint">{t("check.hint")}</span>}
                {validation.state === "checking" && <span className="player-check__hint">{t("checking")}</span>}
                {validated && validation.state === "ok" && (
                  <div className={`player-card ${validation.nickname ? "" : "player-card--warn"}`}>
                    <span>{validation.nickname ? t("nick.yours") : t("nick.id")}</span>
                    <b>{validation.nickname || accountText(fields)}</b>
                    <small>{validation.nickname ? t("nick.confirm") : t("nick.none")}</small>
                  </div>
                )}
                {validation.state === "error" && (
                  <>
                    <span className="player-check__warn">{validation.message}</span>
                    <button type="button" className="btn btn--ghost" onClick={() => setCheckAttempt((n) => n + 1)}>
                      {t("check.retry")}
                    </button>
                  </>
                )}
              </div>

              <label>
                <span>{t("promo.label")}</span>
                <div className="promo-row">
                  <input
                    value={promoCode}
                    onChange={(e) => {
                      setPromoCode(e.target.value);
                      setPromo(null);
                      setPromoMsg("");
                    }}
                    placeholder={t("promo.ph")}
                    autoComplete="off"
                  />
                  <button type="button" className="btn btn--ghost" onClick={applyPromo} disabled={!promoCode.trim()}>
                    {t("promo.apply")}
                  </button>
                </div>
              </label>
              {promoMsg && <div className={`status ${promo ? "status--ok" : "status--warn"}`}>{promoMsg}</div>}

              {game.minAge && (
                <div className="age-note">
                  <strong>{t("age.title", { n: game.minAge })}</strong>
                  <p>{t("age.text", { n: game.minAge })}</p>
                </div>
              )}

              <button type="button" className="btn btn--primary" onClick={goToPayment} disabled={busy}>
                {busy ? t("btn.creating") : t("btn.toPay")}
              </button>
            </div>
          </>
        )}

        {step === 2 && order && (
          <div className="payment-box">
            <div className={`player-card ${order.nickname ? "" : "player-card--warn"}`}>
              <span>{t("nick.order")}</span>
              <b>{order.nickname || accountText(order.fields)}</b>
              <small>{order.nickname ? accountText(order.fields) : t("nick.none")}</small>
            </div>
            <PaymentOptions order={order} tab={payTab} country={payCountry} onTab={setPayTab} onCountry={setPayCountry} />
            {payTab === "kg" && (
              <div className="payment-box__notice">
                <b>{t("pay.exact")}</b>{t("pay.exactRest")}
                {foreign && <> {t("pay.foreign")}</>}
              </div>
            )}

            {countdown && (
              <div className={`payment-box__timer ${countdown.expired ? "payment-box__timer--expired" : ""}`}>
                {countdown.expired ? t("pay.expired") : <>{t("pay.within")} <b>{countdown.text}</b></>}
              </div>
            )}

            <button type="button" className="btn btn--primary" onClick={confirmPaid} disabled={busy || countdown?.expired}>
              {busy ? t("pay.sending") : t("pay.paid")}
            </button>
            <button type="button" className="btn btn--ghost" onClick={cancelOrder} disabled={busy}>
              {t("pay.cancel")}
            </button>
          </div>
        )}

        {step === 3 && order && <OrderReceipt order={order} onNew={reset} />}

        {status && <div className="status status--warn">{status}</div>}
      </section>
    </div>
  );
}
