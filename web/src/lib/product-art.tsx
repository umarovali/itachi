import type { ReactNode } from "react";
import { CurrencyArt, TicketArt, type TicketKind } from "../components/CurrencyArt";
import { LordsDiamonds, LordsPass } from "../components/LordsArt";
import { TelegramPremiumArt, TelegramStarsArt } from "../components/TelegramArt";
import { PubgVoucherArt } from "../components/PubgVoucherArt";
import type { Product } from "./api";

export interface ProductArt {
  /** содержимое плитки над названием */
  tile: ReactNode;
}

// сколько рядов в пирамиде у пакетов одной игры (по возрастанию цены)
const MAX_LEVEL = 6;

// Картинки пакетов по размеру (от меньшего к большему): вырезанные PNG без фона
const PACK_PHOTOS: Record<string, string[]> = {
  "free-fire": ["ff-110", "ff-341", "ff-572", "ff-1166", "ff-2398", "ff-6160"],
  pubg: ["pubg-60", "pubg-325", "pubg-660", "pubg-1800", "pubg-3850"],
  "mobile-legends": ["ml-55", "ml-165", "ml-275", "ml-565", "ml-1155"],
  "genshin-impact": ["gi-60", "gi-330", "gi-1090", "gi-2240"],
  roblox: ["rb-50", "rb-100", "rb-400", "rb-800", "rb-1700"],
};
// Free Fire: ваучеры — фото во всю плитку
const FF_VOUCHER_PHOTOS: Partial<Record<TicketKind, string>> = { lite: "/products/ff-lite.jpg", week: "/products/ff-weekly.jpg", month: "/products/ff-monthly.jpg" };

// Готовые плитки 4:3 с фоном (web/public/products/*.webp), от меньшего пакета к большему
const seq = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);
const SCENE_PACKS: Record<string, string[]> = {
  "super-sus": seq("sus", 6),
  "whiteout-survival": seq("frost", 10),
  "love-and-deepspace": seq("lad", 6),
  "where-winds-meet": seq("bead", 9),
  "zenless-zone-zero": seq("zzz", 6),
  "watcher-of-realms": seq("wgold", 8),
  grandmobile: seq("gc", 8),
  "oxide-survival-island": seq("oxide", 9),
  "oxide-survival-island/bp": seq("oxide-bp", 3), // BP Coins — отдельная валюта, свой ряд картинок
};
// Наборы и подписки этих игр: по артикулу
const SCENE_VOUCHERS: Record<string, Array<[RegExp, string]>> = {
  "super-sus": [[/weekly/, "sus-week"], [/monthly/, "sus-month"], [/vip/, "sus-vip"], [/super-pass/, "sus-pass"]],
  "where-winds-meet": [[/monthly/, "bead-month"], [/elite/, "bead-elite"], [/premium/, "bead-premium"]],
  "zenless-zone-zero": [[/inter-knot/, "zzz-vip"]],
  "honkai-star-rail": [[/express-supply/, "hsr-pass"]],
  "magic-chess": [[/weekly/, "mc-week"]],
};
// Magic Chess: количество написано на самой картинке, поэтому выбираем строго по нему («150+15»)
const MAGIC_CHESS_PACKS = new Set(["50-50", "50-5", "150-15", "150-150", "250-250", "250-25", "500-500", "500-65", "1000-155", "1500-265", "2500-475", "5000-1000"]);
// Honkai: Star Rail: на картинке количество осколков вместе с бонусом («980 + 110» — 1090), тоже выбираем строго по нему
const HSR_PACKS = new Set([60, 330, 1090, 2240, 3880, 8080]);

function sceneOf(game: string, p: Product, packs: Product[]): string | null {
  if (p.type === "voucher") return SCENE_VOUCHERS[game]?.find(([re]) => re.test(p.sku))?.[1] ?? null;
  if (game === "magic-chess") {
    const m = /^(\d+)\s*\+\s*(\d+)/.exec(p.name);
    const key = m ? `${m[1]}-${m[2]}` : "";
    return MAGIC_CHESS_PACKS.has(key) ? `mc-${key}` : null;
  }
  if (game === "honkai-star-rail") {
    const total = (p.name.match(/\d+/g) ?? []).reduce((sum, n) => sum + Number(n), 0);
    return HSR_PACKS.has(total) ? `hsr-${total}` : null;
  }
  const keyOf = (x: Product) => (`${game}/${x.type}` in SCENE_PACKS ? `${game}/${x.type}` : game);
  const list = SCENE_PACKS[keyOf(p)];
  if (!list) return null;
  const row = packs.filter((x) => keyOf(x) === keyOf(p));
  const i = Math.max(0, row.findIndex((x) => x.sku === p.sku));
  return list[row.length <= list.length ? i : Math.round((i * (list.length - 1)) / (row.length - 1))] ?? null;
}

/** вырезанный предмет на фоне игры (фон — в стилях по классу игры) */
const cutout = (game: string, name: string) => (
  <img className={`tile-art__photo tile-art__photo--cutout tile-art__photo--${game}`} src={`/products/${name}.png`} alt="" loading="lazy" decoding="async" />
);
const photo = (src: string) => <img className="tile-art__photo" src={src} alt="" loading="lazy" decoding="async" />;

function ticketKind(p: Product): TicketKind {
  const id = `${p.sku} ${p.name}`.toLowerCase();
  if (/\blite\b/.test(id)) return "lite";
  if (id.includes("welkin")) return "welkin";
  if (id.includes("month") || id.includes("inter-knot")) return "month";
  if (id.includes("vip")) return "vip";
  if (id.includes("week")) return "week";
  if (id.includes("pass")) return "pass";
  if (id.includes("premium")) return "premium";
  if (id.includes("pack")) return "pack";
  return "week";
}

function labelOf(game: string, p: Product): ReactNode {
  if (game === "steam") {
    const usd = /(\d+)\s*\$/.exec(p.name)?.[1];
    return usd ? <><b>{usd}</b><small>Steam</small></> : null;
  }
  return null;
}

/** Плитка-картинка для карточки товара: фото пакета, валюта игры (больше пакет — больше пирамида) или билет для наборов */
export function makeProductArt(game: string, products: Product[]): (p: Product) => ProductArt | null {
  const packs = products.filter((p) => p.type !== "voucher").sort((a, b) => a.priceKgs - b.priceKgs);
  // самый маленький пакет — 1 предмет; дальше по одному ряду, но не больше 6 рядов
  const levelOf = new Map(
    packs.map((p, i) => [p.sku, packs.length <= MAX_LEVEL ? i + 1 : 1 + Math.round((i * (MAX_LEVEL - 1)) / (packs.length - 1))]),
  );
  const photos = PACK_PHOTOS[game];
  return (p) => {
    if (game === "telegram") {
      if (p.type === "stars") return { tile: <TelegramStarsArt /> };
      const months = Number(/(\d+)/.exec(p.name)?.[1]);
      if (months) return { tile: <TelegramPremiumArt months={months} /> };
    }
    const label = labelOf(game, p);
    if (label) return { tile: <span className={`tile-art__label tile-art__label--${game}`}>{label}</span> };
    if (game === "lords-mobile") {
      if (p.type === "voucher") return { tile: <LordsPass month={ticketKind(p) === "month"} /> };
      const size = packs.length > 1 ? Math.max(0, packs.findIndex((x) => x.sku === p.sku)) / (packs.length - 1) : 0;
      return { tile: <LordsDiamonds amount={/\d+/.exec(p.name)?.[0] ?? ""} size={size} /> };
    }
    const scene = sceneOf(game, p, packs);
    if (scene) return { tile: <img className="tile-art__scene" src={`/products/${scene}.webp`} alt="" loading="lazy" decoding="async" /> };
    const level = levelOf.get(p.sku) ?? 1;
    if (p.type === "voucher") {
      if (game === "free-fire") {
        const src = FF_VOUCHER_PHOTOS[ticketKind(p)];
        if (src) return { tile: photo(src) };
      }
      if (game === "genshin-impact") return { tile: cutout(game, "gi-welkin") };
      if (game === "pubg" || game === "mobile-legends") return { tile: <PubgVoucherArt game={game} /> };
      return { tile: <TicketArt game={game} kind={ticketKind(p)} /> };
    }
    if (photos) return { tile: cutout(game, photos[Math.min(photos.length, level) - 1]!) };
    return { tile: <CurrencyArt game={game} type={p.type} level={level} /> };
  };
}
