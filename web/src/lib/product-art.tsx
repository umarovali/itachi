import type { ReactNode } from "react";
import { IconVoucher } from "../components/Icons";
import type { Product } from "./api";
import { unitWord } from "./product-name";

// Синие алмазы Free Fire: от простого к самому эффектному (по возрастанию пакета)
const FF_GEMS = [1, 6, 5, 3, 2, 4].map((n) => `/gems/ff-gem-${n}.png`);

export interface ProductArt {
  /** содержимое плитки над названием */
  tile: ReactNode;
}

const amountOf = (p: Product) => /\d[\d\s]*/.exec(p.name)?.[0].replace(/\s/g, "") ?? "";

// значок ваучера: срок в днях (7 или 30) — понятно на любом языке; «лайт» — отдельным цветом
function voucherBadge(p: Product) {
  const id = `${p.sku} ${p.name}`.toLowerCase();
  return { monthly: id.includes("month"), lite: id.includes("lite") };
}

/** Плитка-картинка для карточки товара (null — обычная плитка с кристаллом) */
export function makeProductArt(game: string, products: Product[]): (p: Product) => ProductArt | null {
  if (game !== "free-fire") return () => null;
  const diamonds = products.filter((p) => p.type === "diamond").sort((a, b) => a.priceKgs - b.priceKgs);
  const gemOf = new Map(diamonds.map((p, i) => [p.sku, FF_GEMS[Math.min(FF_GEMS.length - 1, Math.floor((i * FF_GEMS.length) / diamonds.length))]]));
  return (p) => {
    const gem = gemOf.get(p.sku);
    if (gem) {
      const n = amountOf(p);
      return {
        tile: (
          <>
            <img className="tile-art__gem" src={gem} alt="" width={120} height={120} loading="lazy" decoding="async" />
            {n && (
              <span className="tile-art__amount">
                <b>{n}</b>
                <small>{unitWord("diamond", Number(n))}</small>
              </span>
            )}
          </>
        ),
      };
    }
    if (p.type === "voucher") {
      const { monthly, lite } = voucherBadge(p);
      return {
        tile: (
          <>
            <IconVoucher size={64} />
            <span className={`tile-art__badge ${monthly ? "tile-art__badge--gold" : lite ? "tile-art__badge--lite" : ""}`}>
              {monthly ? 30 : 7}
            </span>
          </>
        ),
      };
    }
    return null;
  };
}
