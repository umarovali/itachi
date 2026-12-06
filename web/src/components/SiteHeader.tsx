import { Link, NavLink } from "react-router-dom";
import GameSearch from "./GameSearch";
import LocalePicker from "./LocalePicker";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import { useI18n } from "../lib/i18n";
import { IconGrid, IconHome, IconReceipt, IconStar } from "./Icons";

export default function SiteHeader() {
  const { t } = useI18n();
  return (
    <header className="site-header">
      <Link className="site-header__brand" to="/" aria-label={t("aria.home")}>
        <img className="site-header__logo" src="/logo-icon.png" alt="" width={44} height={44} />
        <span className="site-header__wordmark">
          Faa<span className="site-header__pay">Pay</span>
        </span>
      </Link>

      <GameSearch />

      <nav className="site-header__nav" aria-label={t("aria.menu")}>
        <NavLink to="/" end className={({ isActive }) => `site-header__link ${isActive ? "is-active" : ""}`} title={t("nav.home")}>
          <IconHome size={18} /> <span className="site-header__label">{t("nav.home")}</span>
        </NavLink>
        <Link to="/#games" className="site-header__link" title={t("nav.catalog")}><IconGrid size={18} /> <span className="site-header__label">{t("nav.catalog")}</span></Link>
        <NavLink to="/reviews" className={({ isActive }) => `site-header__link ${isActive ? "is-active" : ""}`} title={t("nav.reviews")}>
          <IconStar size={18} /> <span className="site-header__label">{t("nav.reviews")}</span>
        </NavLink>
        <NavLink to="/orders" className={({ isActive }) => `site-header__link ${isActive ? "is-active" : ""}`} title={t("nav.orders")}>
          <IconReceipt size={18} /> <span className="site-header__label">{t("nav.orders")}</span>
        </NavLink>
      </nav>

      <div className="site-header__actions">
        <ThemeToggle />
        <LocalePicker />
        <MobileMenu />
      </div>
    </header>
  );
}
