import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type Me } from "./api";
import AnalyticsPage from "./pages/Analytics";
import Login from "./pages/Login";
import Orders from "./pages/Orders";
import Products from "./pages/Products";
import Promos from "./pages/Promos";
import Reviews from "./pages/Reviews";

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"loading" | "guest" | "in" | "offline">("loading");
  const [page, setPage] = useState<"orders" | "analytics" | "products" | "promos" | "reviews">("orders");

  const check = useCallback(() => {
    api
      .me()
      .then((m) => {
        setMe(m);
        setState("in");
      })
      .catch((e: ApiError) => setState(e.status === 401 ? "guest" : "offline"));
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const logout = async () => {
    await api.logout().catch(() => {});
    setMe(null);
    setState("guest");
  };

  if (state === "loading") return <div className="center-note">Загрузка…</div>;
  if (state === "offline")
    return (
      <div className="center-note">
        Сервер недоступен. <button className="btn btn--ghost" onClick={check}>Повторить</button>
      </div>
    );
  if (state === "guest" || !me) return <Login onLoggedIn={check} />;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar__brand">
          <img className="topbar__logo" src="/logo-icon.png" alt="" width={36} height={36} />
          <span className="topbar__wordmark">
            FaaPay<b>ADMIN</b>
          </span>
        </div>
        <nav className="topbar__nav" aria-label="Разделы">
          <button type="button" className={`topbar__link ${page === "orders" ? "topbar__link--active" : ""}`} onClick={() => setPage("orders")}>
            Заказы
          </button>
          <button type="button" className={`topbar__link ${page === "analytics" ? "topbar__link--active" : ""}`} onClick={() => setPage("analytics")}>
            Аналитика
          </button>
          <button type="button" className={`topbar__link ${page === "products" ? "topbar__link--active" : ""}`} onClick={() => setPage("products")}>
            Товары
          </button>
          <button type="button" className={`topbar__link ${page === "promos" ? "topbar__link--active" : ""}`} onClick={() => setPage("promos")}>
            Промокоды
          </button>
          <button type="button" className={`topbar__link ${page === "reviews" ? "topbar__link--active" : ""}`} onClick={() => setPage("reviews")}>
            Отзывы
          </button>
          {me.role === "superadmin" && <span className="topbar__link topbar__link--soon" title="Скоро">Админы</span>}
        </nav>
        <div className="topbar__me">
          <span className="topbar__role">{me.role === "superadmin" ? "👑 Суперадмин" : "🛡 Админ"}</span>
          <span className="topbar__name">{me.name ?? me.tgId}</span>
          <button className="btn btn--ghost btn--sm" onClick={logout}>
            Выйти
          </button>
        </div>
      </header>
      <main className="content">
        {page === "orders" && <Orders onUnauthorized={() => setState("guest")} />}
        {page === "analytics" && <AnalyticsPage onUnauthorized={() => setState("guest")} />}
        {page === "products" && <Products onUnauthorized={() => setState("guest")} />}
        {page === "promos" && <Promos onUnauthorized={() => setState("guest")} />}
        {page === "reviews" && <Reviews onUnauthorized={() => setState("guest")} />}
      </main>
    </div>
  );
}
