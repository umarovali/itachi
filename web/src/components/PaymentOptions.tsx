import { useState } from "react";
import { FOREIGN_CARD, FOREIGN_PAY_ENABLED, PAY_LINK, PAY_METHOD_ID, PAY_QR_IMAGE, RU_PHONE } from "../data/payment-methods";
import type { Order } from "../lib/api";
import { PAY_CURRENCY, formatMoney, somToDisplay, type CurrencyCode } from "../lib/currency";
import { useI18n } from "../lib/i18n";
import { useStore } from "../lib/store";
import Flag from "./Flag";

export type PayTab = "kg" | "foreign" | "ru";
export type ForeignCountry = "kz" | "uz" | "tj";

const COUNTRIES: ForeignCountry[] = ["kz", "uz", "tj"];
// валюта страны для подсказки «≈ сумма»; у сомони курса нет — показываем только сомы
const COUNTRY_CURRENCY: Partial<Record<ForeignCountry, CurrencyCode>> = { kz: "KZT", uz: "UZS" };

/** Какой способ оплаты открыть сразу — по валюте, выбранной на сайте */
export function defaultPay(currency: CurrencyCode): { tab: PayTab; country: ForeignCountry } {
  if (!FOREIGN_PAY_ENABLED) return { tab: "kg", country: "kz" };
  if (currency === "KZT") return { tab: "foreign", country: "kz" };
  if (currency === "UZS") return { tab: "foreign", country: "uz" };
  if (currency === "RUB") return { tab: "ru", country: "kz" };
  return { tab: "kg", country: "kz" };
}

/** id способа оплаты, который уходит на сервер и в бот */
export function payMethodId(tab: PayTab, country: ForeignCountry): string {
  if (tab === "foreign") return `card-${country}`;
  if (tab === "ru") return "ru-phone";
  return PAY_METHOD_ID;
}

const groupCard = (n: string) => n.replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");

function CopyButton({ text, label, primary }: { text: string; label: string; primary?: boolean }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={primary ? `btn btn--primary payment-box__pay pay-copy-main ${done ? "pay-copy-main--done" : ""}` : `pay-copy ${done ? "pay-copy--done" : ""}`}
      disabled={!text}
      onClick={() => {
        navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            setTimeout(() => setDone(false), 1600);
          },
          () => {},
        );
      }}
    >
      {done ? t("fp.copied") : label}
    </button>
  );
}

interface Props {
  order: Order;
  tab: PayTab;
  country: ForeignCountry;
  onTab: (tab: PayTab) => void;
  onCountry: (c: ForeignCountry) => void;
}

export default function PaymentOptions({ order, tab, country, onTab, onCountry }: Props) {
  const { t } = useI18n();
  const { catalog } = useStore();
  const [way, setWay] = useState<"link" | "qr">("link");
  const som = formatMoney(order.amount, PAY_CURRENCY);

  const local = COUNTRY_CURRENCY[country];
  const approx = catalog && local ? formatMoney(somToDisplay(order.amount, local, catalog.rates), local) : "";

  const cardDigits = FOREIGN_CARD.number.replace(/\D/g, "");
  const phone = RU_PHONE.phone.replace(/[^\d+]/g, "");

  return (
    <div className="pay-options">
      {FOREIGN_PAY_ENABLED && (
      <div className="pay-tabs" role="tablist" aria-label={t("fp.method")}>
        <button type="button" role="tab" aria-selected={tab === "kg"} className={`pay-tab ${tab === "kg" ? "pay-tab--active" : ""}`} onClick={() => onTab("kg")}>
          <Flag country="kg" size={20} />
          <span>{t("fp.tabKg")}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === "foreign"} className={`pay-tab ${tab === "foreign" ? "pay-tab--active" : ""}`} onClick={() => onTab("foreign")}>
          <span className="pay-tab__flags" aria-hidden="true">
            {COUNTRIES.map((c) => (
              <Flag key={c} country={c} size={18} />
            ))}
          </span>
          <span>{t("fp.tabForeign")}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === "ru"} className={`pay-tab ${tab === "ru" ? "pay-tab--active" : ""}`} onClick={() => onTab("ru")}>
          <Flag country="ru" size={20} />
          <span>{t("fp.tabRu")}</span>
        </button>
      </div>
      )}

      {tab === "kg" && (
        <div className="pay-panel pay-panel--kg">
          <div className="pay-tabs pay-tabs--two" role="tablist" aria-label={t("fp.method")}>
            {(["link", "qr"] as const).map((w) => (
              <button key={w} type="button" role="tab" aria-selected={way === w} className={`pay-tab ${way === w ? "pay-tab--active" : ""}`} onClick={() => setWay(w)}>
                <span>{t(`pay.way.${w}`)}</span>
              </button>
            ))}
          </div>

          {way === "link" && (
            <>
              <p>{t("pay.instr")}</p>
              <div className="payment-box__amount">{som}</div>
              <a className="btn btn--primary payment-box__pay" href={PAY_LINK} target="_blank" rel="noreferrer">
                {t("pay.btn", { amount: som })}
              </a>
              <small className="payment-box__hint">{t("pay.hint")}</small>
            </>
          )}

          {way === "qr" && (
            <>
              <div className="payment-box__amount">{som}</div>
              <div className="pay-qr">
                <img src={PAY_QR_IMAGE} width={260} height={260} alt={t("qr.alt")} />
                <a className="pay-copy" href={PAY_QR_IMAGE} download="faapay-qr.png">
                  {t("qr.save")}
                </a>
              </div>
              <ol className="pay-steps">
                <li>{t("qr.s1")}</li>
                <li>{t("qr.s2")}</li>
                <li>{t("qr.s3", { amount: som })}</li>
              </ol>
            </>
          )}
        </div>
      )}

      {tab === "foreign" && (
        <div className="pay-panel">
          <div className="pay-countries" role="radiogroup" aria-label={t("fp.country")}>
            {COUNTRIES.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={c === country}
                className={`pay-country ${c === country ? "pay-country--active" : ""}`}
                onClick={() => onCountry(c)}
              >
                <Flag country={c} size={26} />
                <span>{t(`fp.c.${c}`)}</span>
              </button>
            ))}
          </div>

          <div className="pay-card" aria-label={t("fp.cardLabel")}>
            <div className="pay-card__top">
              <b className="pay-card__bank">{FOREIGN_CARD.bank}</b>
              <svg className="pay-card__wave" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M8.5 7.5a6.5 6.5 0 0 1 0 9M12 5a10 10 0 0 1 0 14M5 10a3 3 0 0 1 0 4" />
              </svg>
            </div>
            <span className="pay-card__chip" aria-hidden="true" />
            <div className={`pay-card__number ${cardDigits ? "" : "pay-card__number--empty"}`}>
              {cardDigits ? groupCard(cardDigits) : "0000 0000 0000 0000"}
            </div>
            <div className="pay-card__bottom">
              <span className="pay-card__holder">{FOREIGN_CARD.holder}</span>
              <span className="pay-card__visa">VISA</span>
            </div>
          </div>
          <CopyButton primary text={cardDigits} label={t("fp.copyCard")} />
          <small className="payment-box__hint">{cardDigits ? t("fp.howPay") : t("fp.soon")}</small>

          <dl className="pay-facts">
            <div>
              <dt>{t("fp.send")}</dt>
              <dd>
                <b>{som}</b>
                {approx && <span> ≈ {approx}</span>}
              </dd>
            </div>
            <div>
              <dt>{t("fp.comment")}</dt>
              <dd>
                <b className="pay-facts__code">{order.id}</b>
                <CopyButton text={order.id} label={t("fp.copy")} />
              </dd>
            </div>
          </dl>

          <ol className="pay-steps">
            <li>{t(`fp.s1.${country}`)}</li>
            <li>{t("fp.s2")}</li>
            <li>{t("fp.s3", { amount: som })}</li>
          </ol>
          <div className="payment-box__notice">{t("fp.note")}</div>
        </div>
      )}

      {tab === "ru" && (
        <div className="pay-panel">
          <div className="pay-phone">
            <span className="pay-phone__label">{t("fp.ruTo", { bank: RU_PHONE.bank })}</span>
            <b className={`pay-phone__num ${phone ? "" : "pay-phone__num--empty"}`}>{phone ? phone.replace(/^(\+996)(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4") : "+996 XXX XXX XXX"}</b>
            <span className="pay-phone__holder">{RU_PHONE.holder}</span>
          </div>
          <CopyButton primary text={phone} label={t("fp.copyPhone")} />
          <small className="payment-box__hint">{phone ? t("fp.howPay") : t("fp.soon")}</small>

          <dl className="pay-facts">
            <div>
              <dt>{t("fp.send")}</dt>
              <dd>
                <b>{som}</b>
                {catalog && <span> ≈ {formatMoney(somToDisplay(order.amount, "RUB", catalog.rates), "RUB")}</span>}
              </dd>
            </div>
            <div>
              <dt>{t("fp.comment")}</dt>
              <dd>
                <b className="pay-facts__code">{order.id}</b>
                <CopyButton text={order.id} label={t("fp.copy")} />
              </dd>
            </div>
          </dl>

          <ol className="pay-steps">
            <li>{t("fp.ru1")}</li>
            <li>{t("fp.ru2", { bank: RU_PHONE.bank })}</li>
            <li>{t("fp.s3", { amount: som })}</li>
          </ol>
          <div className="payment-box__notice">{t("fp.note")}</div>
        </div>
      )}
    </div>
  );
}
