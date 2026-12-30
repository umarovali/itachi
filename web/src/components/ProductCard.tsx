import type { CSSProperties } from "react";
import { GAME_COLORS } from "../data/game-colors";
import type { Product } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { ProductArt } from "../lib/product-art";
import { localizeProductName } from "../lib/product-name";
import { onSale, useStore } from "../lib/store";
import { Gem, IconArrow, IconCheck, IconFire } from "./Icons";

interface Props {
  product: Product;
  active: boolean;
  art?: ProductArt | null;
  onSelect: (product: Product) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

function untilText(iso: string): string {
  const d = new Date(iso);
  const date = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  return d.getTime() - Date.now() < 86_400_000 ? `${date}, ${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
}

export default function ProductCard({ product, active, art, onSelect }: Props) {
  const { priceOf, display } = useStore();
  const { t } = useI18n();
  const price = priceOf(product);
  const sale = onSale(product);
  const off = sale ? Math.round(((product.oldPriceKgs! - product.priceKgs) / product.oldPriceKgs!) * 100) : 0;
  return (
    <button
      type="button"
      className={`product-card ${active ? "product-card--active" : ""} ${sale ? "product-card--sale" : ""}`}
      style={{ "--game": GAME_COLORS[product.game] } as CSSProperties}
      onClick={() => onSelect(product)}
      aria-pressed={active}
    >
      <span className="product-card__tile tile-art">
        {art?.tile ?? <Gem className="tile-art__fallback" />}
        {sale && (
          <span className="product-card__sale-badge">
            <IconFire size={13} />
            {off > 0 ? `−${off}%` : t("sale.badge")}
          </span>
        )}
      </span>
      <span className="product-card__name">{localizeProductName(product.name)}</span>
      {product.note && <span className="product-card__note">{product.note}</span>}
      {sale && product.saleUntil && <span className="product-card__until">{t("sale.until", { d: untilText(product.saleUntil) })}</span>}
      <span className="product-card__foot">
        <span className="product-card__prices">
          {sale && price !== null && <s className="product-card__old">{display(product.oldPriceKgs!)}</s>}
          <span className="product-card__price">{price === null ? "…" : product.unit ? t("price.from", { p: display(price) }) : display(price)}</span>
        </span>
        <span className="product-card__go" aria-hidden="true">
          {active ? <IconCheck size={15} /> : <IconArrow size={16} />}
        </span>
      </span>
    </button>
  );
}
