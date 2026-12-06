import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useGames } from "../lib/store";
import GameSearch from "./GameSearch";
import { useI18n } from "../lib/i18n";
import { applyTheme, getTheme } from "../lib/theme";
import { IconArrow, IconGrid, IconHeadset, IconHome, IconReceipt, IconSend, IconStar } from "./Icons";

const CHANNEL = "https://t.me/+CupXqM_28Bc4Njky";
const SUPPORT = "https://t.me/faapaysupport";

/** Бургер-меню для ноутбуков, планшетов и телефонов: кнопка в шапке + выезжающая панель */
export default function MobileMenu() {
  const { t } = useI18n();
  const games = useGames();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(() => getTheme() === "dark");

  // закрываем меню при переходе на другую страницу
  useEffect(() => setOpen(false), [pathname, hash]);

  useEffect(() => {
    if (!open) return;
    setDark(getTheme() === "dark");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    applyTheme(next);
    setDark(!dark);
  };

  return (
    <>
      <button
        type="button"
        className={`burger ${open ? "burger--open" : ""}`}
        aria-label={open ? t("menu.close") : t("menu.open")}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span />
        <span />
        <span />
      </button>

      {createPortal(
        <div className={`mmenu ${open ? "mmenu--open" : ""}`} aria-hidden={!open}>
          <div className="mmenu__backdrop" onClick={() => setOpen(false)} />
          <aside id="mobile-menu" className="mmenu__panel" role="dialog" aria-modal="true" aria-label={t("aria.menu")}>
            <div className="mmenu__head">
              <Link to="/" className="mmenu__brand" tabIndex={open ? 0 : -1}>
                <img src="/logo-icon.png" alt="" width={40} height={40} />
                <span>
                  Faa<b>Pay</b>
                </span>
              </Link>
              <button type="button" className="mmenu__close" onClick={() => setOpen(false)} aria-label={t("menu.close")} tabIndex={open ? 0 : -1}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            {open && <GameSearch onPick={() => setOpen(false)} />}

            <nav className="mmenu__nav">
              <NavLink to="/" end className={({ isActive }) => `mmenu__link ${isActive && hash !== "#games" ? "is-active" : ""}`} tabIndex={open ? 0 : -1}>
                <span className="mmenu__icon"><IconHome size={20} /></span>
                {t("nav.home")}
                <IconArrow size={16} />
              </NavLink>
              <Link to="/#games" className={`mmenu__link ${pathname === "/" && hash === "#games" ? "is-active" : ""}`} tabIndex={open ? 0 : -1}>
                <span className="mmenu__icon"><IconGrid size={20} /></span>
                {t("nav.catalog")}
                <IconArrow size={16} />
              </Link>
              <NavLink to="/reviews" className={({ isActive }) => `mmenu__link ${isActive ? "is-active" : ""}`} tabIndex={open ? 0 : -1}>
                <span className="mmenu__icon"><IconStar size={20} /></span>
                {t("nav.reviews")}
                <IconArrow size={16} />
              </NavLink>
              <NavLink to="/orders" className={() => `mmenu__link ${pathname === "/orders" || pathname.startsWith("/order/") ? "is-active" : ""}`} tabIndex={open ? 0 : -1}>
                <span className="mmenu__icon"><IconReceipt size={20} /></span>
                {t("nav.orders")}
                <IconArrow size={16} />
              </NavLink>
            </nav>

            <h3 className="mmenu__label">{t("menu.games")}</h3>
            <div className="mmenu__games">
              {games.map((g) => (
                <NavLink key={g.slug} to={`/${g.slug}`} className={({ isActive }) => `mmenu__game ${isActive ? "is-active" : ""}`} tabIndex={open ? 0 : -1}>
                  <img src={g.iconUrl} alt="" width={40} height={40} loading="lazy" />
                  <span>{g.title}</span>
                </NavLink>
              ))}
            </div>

            <button type="button" className="mmenu__theme" onClick={toggleTheme} role="switch" aria-checked={dark} tabIndex={open ? 0 : -1}>
              <span className="mmenu__icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              </span>
              {t("menu.darkTheme")}
              <span className="mmenu__switch" aria-hidden="true" />
            </button>

            <div className="mmenu__foot">
              <a className="mmenu__btn" href={SUPPORT} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
                <IconHeadset size={18} /> {t("nav.support")}
              </a>
              <a className="mmenu__btn mmenu__btn--tg" href={CHANNEL} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
                <IconSend size={17} /> Telegram
              </a>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}
