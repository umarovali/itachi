import type { ReactNode } from "react";
import { CurrencyArt, TicketArt, type TicketKind } from "../components/CurrencyArt";
import type { Product } from "./api";

export interface ProductArt {
  /** содержимое плитки над названием */
  tile: ReactNode;
}

// сколько рядов в пирамиде у пакетов одной игры (по возрастанию цены)
const MAX_LEVEL = 6;

function ticketKind(p: Product): TicketKind {
  const id = `${p.sku} ${p.name}`.toLowerCase();
  if (id.includes("lite")) return "lite";
  if (id.includes("welkin")) return "welkin";
  if (id.includes("month")) return "month";
  if (id.includes("pass") || id.includes("pack")) return "pass";
  return "week";
}

/** Плитка-картинка для карточки товара: валюта игры (больше пакет — больше пирамида) или билет для наборов */
export function makeProductArt(game: string, products: Product[]): (p: Product) => ProductArt | null {
  const packs = products.filter((p) => p.type !== "voucher").sort((a, b) => a.priceKgs - b.priceKgs);
  // самый маленький пакет — 1 предмет; дальше по одному ряду, но не больше 6 рядов
  const levelOf = new Map(
    packs.map((p, i) => [p.sku, packs.length <= MAX_LEVEL ? i + 1 : 1 + Math.round((i * (MAX_LEVEL - 1)) / (packs.length - 1))]),
  );
  return (p) => {
    if (p.type === "voucher") return { tile: <TicketArt game={game} kind={ticketKind(p)} /> };
    return { tile: <CurrencyArt game={game} level={levelOf.get(p.sku) ?? 1} /> };
  };
}
