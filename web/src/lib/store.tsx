import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { tr, useI18n } from "./i18n";
import { api, type Catalog, type Product } from "./api";
import { games as allGames, type Game } from "../data/games";
import { detectCurrency, formatDisplay, loadSavedCurrency, saveCurrency, type CurrencyCode } from "./currency";

interface StoreValue {
  catalog: Catalog | null;
  catalogError: boolean;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  priceOf: (product: Product) => number | null;
  display: (som: number) => string;
}

const StoreContext = createContext<StoreValue | null>(null);

export const onSale = (p: Product): boolean => p.oldPriceKgs !== undefined && p.oldPriceKgs > p.priceKgs;

function dropEndedSale(p: Product): Product {
  if (!p.saleUntil || new Date(p.saleUntil).getTime() > Date.now() || p.oldPriceKgs === undefined) return p;
  const { oldPriceKgs, saleUntil: _, ...rest } = p;
  const unit = rest.unit ? { min: rest.unit.min, max: rest.unit.max, priceKgs: rest.unit.oldPriceKgs ?? rest.unit.priceKgs } : undefined;
  return { ...rest, priceKgs: oldPriceKgs, ...(unit ? { unit } : {}) };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n(); // пересоздаём display при смене языка (символ валюты)
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => loadSavedCurrency() ?? detectCurrency());

  useEffect(() => {
    api
      .catalog()
      .then((c) => setCatalog({ ...c, products: c.products.map(dropEndedSale) }))
      .catch(() => setCatalogError(true));
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    saveCurrency(code);
  }, []);

  const priceOf = useCallback((product: Product) => (catalog ? product.priceKgs : null), [catalog]);

  const display = useCallback(
    (som: number) => (catalog ? formatDisplay(som, currency, catalog.rates) : `${som} ${tr("cur.sym.KGS")}`),
    [catalog, currency, lang],
  );

  const value = useMemo(
    () => ({ catalog, catalogError, currency, setCurrency, priceOf, display }),
    [catalog, catalogError, currency, setCurrency, priceOf, display],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useGames(): Game[] {
  const { catalog } = useStore();
  return useMemo(() => {
    if (!catalog) return allGames;
    const present = new Set(catalog.products.map((p) => p.game));
    return allGames.filter((g) => present.has(g.slug));
  }, [catalog]);
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore вне StoreProvider");
  return ctx;
}
