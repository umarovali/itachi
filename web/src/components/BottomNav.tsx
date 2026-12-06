import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { games } from "../data/games";
import { useI18n } from "../lib/i18n";
import { IconGrid, IconHome, IconReceipt, IconStar } from "./Icons";

const TOP_ZONE = 80;
const MIN_DELTA = 6;

function useHideOnScroll(resetKey: string) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => setHidden(false), [resetKey]);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - last;
      if (y < TOP_ZONE) setHidden(false);
      else if (delta > MIN_DELTA) setHidden(true);
      else if (delta < -MIN_DELTA) setHidden(false);
      else return;
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return hidden;
}

export default function BottomNav() {
  const { t } = useI18n();
  const { pathname, hash } = useLocation();
  const hidden = useHideOnScroll(pathname + hash);
  const slug = pathname.slice(1);
  const inCatalog = (pathname === "/" && hash === "#games") || games.some((g) => g.slug === slug);
  const cls = ({ isActive }: { isActive: boolean }) => `bottom-nav__item ${isActive ? "is-active" : ""}`;

  return (
    <nav className={`bottom-nav ${hidden ? "bottom-nav--hidden" : ""}`} aria-label={t("aria.menu")}>
      <NavLink to="/" end className={({ isActive }) => cls({ isActive: isActive && !inCatalog })}>
        <IconHome size={22} />
        <span>{t("nav.home")}</span>
      </NavLink>
      <Link to="/#games" className={cls({ isActive: inCatalog })} aria-current={inCatalog ? "page" : undefined}>
        <IconGrid size={22} />
        <span>{t("nav.catalog")}</span>
      </Link>
      <NavLink to="/reviews" className={cls}>
        <IconStar size={22} />
        <span>{t("nav.reviews")}</span>
      </NavLink>
      <NavLink to="/orders" className={() => cls({ isActive: pathname === "/orders" || pathname.startsWith("/order/") })}>
        <IconReceipt size={22} />
        <span>{t("nav.orders")}</span>
      </NavLink>
    </nav>
  );
}
