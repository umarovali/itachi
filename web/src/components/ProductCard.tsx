import type { Product } from "../lib/api";
import type { ProductArt } from "../lib/product-art";
import { localizeProductName } from "../lib/product-name";
import { useStore } from "../lib/store";
import { Gem, IconArrow, IconCheck } from "./Icons";

interface Props {
  product: Product;
  active: boolean;
  art?: ProductArt | null;
  onSelect: (product: Product) => void;
}

export default function ProductCard({ product, active, art, onSelect }: Props) {
  const { priceOf, display } = useStore();
  const price = priceOf(product);
  return (
    <button
      type="button"
      className={`product-card ${active ? "product-card--active" : ""}`}
      onClick={() => onSelect(product)}
      aria-pressed={active}
    >
      <span className="product-card__tile tile-art">{art?.tile ?? <Gem className="tile-art__fallback" />}</span>
      <span className="product-card__name">{localizeProductName(product.name)}</span>
      {product.note && <span className="product-card__note">{product.note}</span>}
      <span className="product-card__foot">
        <span className="product-card__price">{price === null ? "…" : display(price)}</span>
        <span className="product-card__go" aria-hidden="true">
          {active ? <IconCheck size={15} /> : <IconArrow size={16} />}
        </span>
      </span>
    </button>
  );
}
