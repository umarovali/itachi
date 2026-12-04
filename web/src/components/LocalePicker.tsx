import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CURRENCIES, CURRENCY_LIST, type CurrencyCode } from "../lib/currency";
import { LANGS, useI18n, type Lang } from "../lib/i18n";
import { useStore } from "../lib/store";
import Flag, { type Country } from "./Flag";

const CURRENCY_COUNTRY: Record<CurrencyCode, Country> = { KGS: "kg", RUB: "ru", KZT: "kz", UZS: "uz" };
const LANG_COUNTRY: Record<Lang, Country> = { ru: "ru", ky: "kg", kk: "kz", uz: "uz", en: "gb" };

/** Кнопка в шапке (флаг · валюта · язык) и окно «Валюта и язык» */
export default function LocalePicker() {
  const { currency, setCurrency } = useStore();
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const doneRef = useRef<HTMLButtonElement>(null);
  const current = CURRENCIES[currency];
  const currentLang = LANGS.find((l) => l.code === lang)!;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    doneRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="locale-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${t("picker.title")}: ${t(`cur.${current.code}`)}, ${currentLang.native}`}
        onClick={() => setOpen(true)}
      >
        <Flag country={CURRENCY_COUNTRY[currency]} size={26} />
        <b>{current.code}</b>
        <span className="locale-btn__lang">· {currentLang.short}</span>
      </button>

      {open &&
        createPortal(
          <div className="locale-modal" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
            <div className="locale-modal__box" role="dialog" aria-modal="true" aria-labelledby="locale-title">
              <div className="locale-modal__head">
                <div>
                  <h2 id="locale-title">{t("picker.title")}</h2>
                  <p>{t("picker.sub")}</p>
                </div>
                <button type="button" className="locale-modal__close" onClick={() => setOpen(false)} aria-label={t("picker.close")}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>

              <h3 className="locale-modal__label">{t("picker.currency")}</h3>
              <div className="locale-modal__currencies" role="radiogroup" aria-label={t("picker.currency")}>
                {CURRENCY_LIST.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    role="radio"
                    aria-checked={c.code === currency}
                    className={`cur-option ${c.code === currency ? "cur-option--active" : ""}`}
                    onClick={() => setCurrency(c.code)}
                  >
                    <Flag country={CURRENCY_COUNTRY[c.code]} size={44} />
                    <span className="cur-option__text">
                      <b>{t(`cur.${c.code}`)}</b>
                      <small>{t(`country.${c.code}`)}</small>
                    </span>
                    <span className="cur-option__sym">{t(`cur.sym.${c.code}`)}</span>
                  </button>
                ))}
              </div>

              <h3 className="locale-modal__label">{t("picker.lang")}</h3>
              <div className="locale-modal__langs" role="radiogroup" aria-label={t("picker.lang")}>
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    role="radio"
                    aria-checked={l.code === lang}
                    className={`lang-option ${l.code === lang ? "lang-option--active" : ""}`}
                    onClick={() => setLang(l.code)}
                  >
                    <Flag country={LANG_COUNTRY[l.code]} size={22} />
                    {l.native}
                  </button>
                ))}
              </div>

              <button ref={doneRef} type="button" className="locale-modal__done" onClick={() => setOpen(false)}>
                {t("picker.done")}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
