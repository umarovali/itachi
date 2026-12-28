import type { DonixClient, DonixOrder, DonixProduct } from "./donix.ts";
import { DonixError } from "./donix-error.ts";

const PRODUCTS: DonixProduct[] = [
  { sku: "freefire-110", name: "110 💎", usd: 0.85 },
  { sku: "freefire-341", name: "341 💎", usd: 2.45 },
  { sku: "freefire-572", name: "572 💎", usd: 3.95 },
  { sku: "freefire-1166", name: "1166 💎", usd: 7.9 },
  { sku: "freefire-2398", name: "2398 💎", usd: 15.3 },
  { sku: "freefire-6160", name: "6160 💎", usd: 38.4 },
  { sku: "freefire-weekly-lite", name: "Weekly Lite", usd: 0.4 },
  { sku: "freefire-weekly", name: "Weekly Voucher", usd: 1.65 },
  { sku: "freefire-monthly", name: "Monthly Voucher", usd: 6.2 },

  { sku: "pubg-60", name: "60 UC", usd: 0.95 },
  { sku: "pubg-325", name: "325 UC", usd: 4.6 },
  { sku: "pubg-660", name: "660 UC", usd: 9.1 },
  { sku: "pubg-1800", name: "1800 UC", usd: 23 },
  { sku: "pubg-3850", name: "3850 UC", usd: 46 },
  { sku: "pubg-weekly-1", name: "Weekly Deal Pack 1", usd: 0.97 },

  { sku: "ml-55", name: "55 алмазов", usd: 0.82, needsServer: true },
  { sku: "ml-165", name: "165 алмазов", usd: 2.4, needsServer: true },
  { sku: "ml-275", name: "275 алмазов", usd: 3.9, needsServer: true },
  { sku: "ml-565", name: "565 алмазов", usd: 7.8, needsServer: true },
  { sku: "ml-1155", name: "1155 алмазов", usd: 15.6, needsServer: true },
  { sku: "ml-weekly", name: "Weekly Diamond Pass", usd: 1.45, needsServer: true },

  { sku: "roblox-50", name: "50 Robux", usd: 1.08 },
  { sku: "roblox-100", name: "100 Robux", usd: 1.95 },
  { sku: "roblox-400", name: "400 Robux", usd: 5.4 },
  { sku: "roblox-800", name: "800 Robux", usd: 10.2 },
  { sku: "roblox-1700", name: "1700 Robux", usd: 20.5 },

  { sku: "genshin-60", name: "60 кристаллов", usd: 1.0, needsServer: true },
  { sku: "genshin-330", name: "330 кристаллов", usd: 4.9, needsServer: true },
  { sku: "genshin-1090", name: "1090 кристаллов", usd: 14.8, needsServer: true },
  { sku: "genshin-2240", name: "2240 кристаллов", usd: 29.5, needsServer: true },
  { sku: "genshin-welkin", name: "Welkin Moon", usd: 4.9, needsServer: true },

  { sku: "lords-395-diamonds", name: "395 Diamonds", usd: 7.23, game: "Lords Mobile" },
  { sku: "lords-785-diamonds", name: "785 Diamonds", usd: 9.14, game: "Lords Mobile" },
  { sku: "lords-1179-diamonds", name: "1179 Diamonds", usd: 16.66, game: "Lords Mobile" },
  { sku: "lords-1964-diamonds", name: "1964 Diamonds", usd: 22.38, game: "Lords Mobile" },
  { sku: "lords-3928-diamonds", name: "3928 Diamonds", usd: 44.61, game: "Lords Mobile" },
  { sku: "lords-7857-diamonds", name: "7857 Diamonds", usd: 95.14, game: "Lords Mobile" },
  { sku: "lords-11785-diamonds", name: "11785 Diamonds", usd: 125.56, game: "Lords Mobile" },
  { sku: "lords-19642-diamonds", name: "19642 Diamonds", usd: 242.53, game: "Lords Mobile" },
  { sku: "lords-monthly-diamond-pass", name: "Monthly Diamond Pass", usd: 22.38, game: "Lords Mobile" },
  { sku: "lords-weekly-diamond-pass", name: "Weekly Diamond Pass", usd: 2.46, game: "Lords Mobile" },
  { sku: "steam-5-usd", name: "Steam 5$", usd: 5.41, game: "Steam" },
  { sku: "steam-10-usd", name: "Steam 10$", usd: 10.81, game: "Steam" },
  { sku: "telegram-premium-3m", name: "Telegram Premium 3 мес.", usd: 13.52, game: "Telegram" },
  { sku: "telegram-premium-6m", name: "Telegram Premium 6 мес.", usd: 18.16, game: "Telegram" },
  { sku: "telegram-premium-12m", name: "Telegram Premium 12 мес.", usd: 32.34, game: "Telegram" },
  { sku: "telegram-stars-base", name: "Telegram Stars", usd: 0.017156, game: "Telegram", unit: { min: 50, max: 10000 } },

  { sku: "hsr-60-shard", name: "60 Oneiric Shard", usd: 1.18, game: "Honkai: Star Rail", needsServer: true },
  { sku: "hsr-express-supply-pass", name: "Express Supply Pass", usd: 5.89, game: "Honkai: Star Rail", needsServer: true },
  { sku: "hsr-330-shard", name: "300 + 30 Oneiric Shard", usd: 5.89, game: "Honkai: Star Rail", needsServer: true },
  { sku: "hsr-1090-shard", name: "980 + 110 Oneiric Shard", usd: 17.66, game: "Honkai: Star Rail", needsServer: true },
  { sku: "hsr-2240-shard", name: "1980 + 260 Oneiric Shard", usd: 35.32, game: "Honkai: Star Rail", needsServer: true },
  { sku: "hsr-3880-shard", name: "3280 + 600 Oneiric Shard", usd: 58.86, game: "Honkai: Star Rail", needsServer: true },
  { sku: "hsr-8080-shard", name: "6480 + 1600 Oneiric Shard", usd: 117.71, game: "Honkai: Star Rail", needsServer: true },
  { sku: "zzz-60-monochromes", name: "60 Monochromes", usd: 1.18, game: "Zenless Zone Zero", needsServer: true },
  { sku: "zzz-inter-knot-membership", name: "Inter-Knot Membership", usd: 5.89, game: "Zenless Zone Zero", needsServer: true },
  { sku: "zzz-330-monochromes", name: "300 + 30 Monochromes", usd: 5.89, game: "Zenless Zone Zero", needsServer: true },
  { sku: "zzz-1090-monochromes", name: "980 + 110 Monochromes", usd: 17.66, game: "Zenless Zone Zero", needsServer: true },
  { sku: "zzz-2240-monochromes", name: "1980 + 260 Monochromes", usd: 35.32, game: "Zenless Zone Zero", needsServer: true },
  { sku: "zzz-3880-monochromes", name: "3280 + 600 Monochromes", usd: 58.86, game: "Zenless Zone Zero", needsServer: true },
  { sku: "zzz-8080-monochromes", name: "6480 + 1600 Monochromes", usd: 117.71, game: "Zenless Zone Zero", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-50-first", name: "50+50 алмазов (бонус за первое пополнение)", usd: 1.05, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-50", name: "50+5 алмазов", usd: 1.05, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-weekly-pass", name: "Недельный пропуск (Weekly Pass)", usd: 2.1, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-150", name: "150+15 алмазов", usd: 3.12, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-150-first", name: "150+150 алмазов (бонус за первое пополнение)", usd: 3.12, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-250-first", name: "250+250 алмазов (бонус за первое пополнение)", usd: 5.2, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-250", name: "250+25 алмазов", usd: 5.2, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-500-first", name: "500+500 алмазов (бонус за первое пополнение)", usd: 10.44, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-500", name: "500+65 алмазов", usd: 10.44, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-1000", name: "1000+155 алмазов", usd: 20.93, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-1500", name: "1500+265 алмазов", usd: 31.3, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-2500", name: "2500+475 алмазов", usd: 52.23, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "magic-chess-go-go-ru-mcgg-ru-5000", name: "5000+1000 алмазов", usd: 104.31, game: "Magic Chess: Go Go (RU)", needsServer: true },
  { sku: "where-winds-meet-60-echo-beads", name: "60 Echo Beads", usd: 1.01, game: "Where Winds Meet" },
  { sku: "where-winds-meet-180-echo-beads", name: "180 Echo Beads", usd: 2.9, game: "Where Winds Meet" },
  { sku: "where-winds-meet-300-echo-beads", name: "300 Echo Beads", usd: 4.85, game: "Where Winds Meet" },
  { sku: "where-winds-meet-monthly-pass", name: "Monthly Pass", usd: 4.85, game: "Where Winds Meet" },
  { sku: "where-winds-meet-elite-battle-pass", name: "Elite Battle Pass", usd: 9.69, game: "Where Winds Meet" },
  { sku: "where-winds-meet-600-echo-beads", name: "600 Echo Beads", usd: 9.69, game: "Where Winds Meet" },
  { sku: "where-winds-meet-900-echo-beads", name: "900 Echo Beads", usd: 14.61, game: "Where Winds Meet" },
  { sku: "where-winds-meet-premium-battle-pass", name: "Premium Battle Pass", usd: 19.38, game: "Where Winds Meet" },
  { sku: "where-winds-meet-1800-echo-beads", name: "1800 Echo Beads", usd: 29.24, game: "Where Winds Meet" },
  { sku: "where-winds-meet-3000-echo-beads", name: "3000 Echo Beads", usd: 48.43, game: "Where Winds Meet" },
  { sku: "where-winds-meet-6000-echo-beads", name: "6000 Echo Beads", usd: 97.71, game: "Where Winds Meet" },
  { sku: "where-winds-meet-12000-echo-beads", name: "12000 Echo Beads", usd: 195.24, game: "Where Winds Meet" },
  { sku: "whiteout-survival-99-frost-stars", name: "99 Frost Stars", usd: 1.17, game: "Whiteout Survival" },
  { sku: "whiteout-survival-299-frost-stars", name: "299 Frost Stars", usd: 3.44, game: "Whiteout Survival" },
  { sku: "whiteout-survival-499-frost-stars", name: "499 Frost Stars", usd: 5.68, game: "Whiteout Survival" },
  { sku: "whiteout-survival-999-frost-stars", name: "999 Frost Stars", usd: 11.64, game: "Whiteout Survival" },
  { sku: "whiteout-survival-1999-frost-stars", name: "1999 Frost Stars", usd: 23.35, game: "Whiteout Survival" },
  { sku: "whiteout-survival-4999-frost-stars", name: "4999 Frost Stars", usd: 56.27, game: "Whiteout Survival" },
  { sku: "whiteout-survival-7499-frost-stars", name: "7499 Frost Stars", usd: 87.63, game: "Whiteout Survival" },
  { sku: "whiteout-survival-9999-frost-stars", name: "9999 Frost Stars", usd: 116.7, game: "Whiteout Survival" },
  { sku: "whiteout-survival-18495-frost-stars", name: "18495 Frost Stars", usd: 215.88, game: "Whiteout Survival" },
  { sku: "whiteout-survival-29999-frost-stars", name: "29999 Frost Stars", usd: 340.97, game: "Whiteout Survival" },
  { sku: "love-and-deepspace-60-crystals", name: "60 Crystals", usd: 0.69, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-300-crystals-30-diamonds", name: "30 алмазов", usd: 2.88, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-aurum-pass", name: "Aurum Pass", usd: 2.88, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-450-crystals-90-diamonds", name: "90 алмазов", usd: 4.52, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-980-crystals-150-diamonds", name: "150 алмазов", usd: 9.69, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-companionship-pack", name: "Companionship Pack", usd: 12.28, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-1980-crystals-360-diamonds", name: "360 алмазов", usd: 19.32, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-3280-crystals-720-diamonds", name: "720 алмазов", usd: 32.05, game: "Love and Deepspace" },
  { sku: "love-and-deepspace-6480-crystals-1600-diamonds", name: "1600 алмазов", usd: 64.09, game: "Love and Deepspace" },
  { sku: "oxide-survival-island-50-50-special-offer", name: "50 + 50 Special Offer", usd: 2.37, game: "Oxide Survival Island" },
  { sku: "oxide-50_5_web_bonus", name: "50 + 5 WEB BONUS", usd: 2.37, game: "Oxide Survival Island" },
  { sku: "oxide-25_bp_coins", name: "25 BP Coins", usd: 5.67, game: "Oxide Survival Island" },
  { sku: "oxide-125_20_web_bonus", name: "125 + 20 WEB BONUS", usd: 5.67, game: "Oxide Survival Island" },
  { sku: "oxide-250_coins_epic_box", name: "250 Coins + Epic Box", usd: 5.67, game: "Oxide Survival Island" },
  { sku: "oxide-250_65_web_bonus", name: "250 + 65 WEB BONUS", usd: 11.25, game: "Oxide Survival Island" },
  { sku: "oxide-75_bp_coins", name: "75 BP Coins", usd: 16.62, game: "Oxide Survival Island" },
  { sku: "oxide-500_175_web_bonus", name: "500 + 175 WEB BONUS", usd: 22.42, game: "Oxide Survival Island" },
  { sku: "oxide-1250_500_web_bonus", name: "1250 + 500 WEB BONUS", usd: 55.91, game: "Oxide Survival Island" },
  { sku: "oxide-250_bp_coins", name: "250 BP Coins", usd: 55.91, game: "Oxide Survival Island" },
  { sku: "oxide-2500_1250_web_bonus", name: "2500 + 1250 WEB BONUS", usd: 111.71, game: "Oxide Survival Island" },
  { sku: "oxide-7500_3750_web_bonus", name: "7500 + 3750 Web Bonus", usd: 330.82, game: "Oxide Survival Island" },
  { sku: "super-sus-ru-supersus-ru-weekly-card", name: "Недельный пропуск (Weekly Pass)", usd: 0.67, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-100", name: "100 Goldstar", usd: 0.67, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-300", name: "300+10 Goldstar", usd: 1.98, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-super-pass", name: "Super Pass", usd: 3.31, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-500", name: "500+20 Goldstar", usd: 3.31, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-1000", name: "1000+60 Goldstar", usd: 6.67, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-super-pass-bundle", name: "Super Pass Bundle", usd: 6.67, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-monthly-card", name: "Monthly Card", usd: 8.7, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-vip-card", name: "Super VIP Card", usd: 9.47, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-2000", name: "2000+180 Goldstar", usd: 13.69, game: "Super Sus (RU)" },
  { sku: "super-sus-ru-supersus-ru-5000", name: "5000+600 Goldstar", usd: 35.12, game: "Super Sus (RU)" },
  { sku: "grandmobile-grandmobile-gc", name: "GC (custom amount)", usd: 0.29, game: "Grandmobile", orderable: false },
  { sku: "grandmobile-grandmobile-150", name: "150 GC", usd: 0.87, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-300", name: "300 GC", usd: 1.63, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-750", name: "750 GC", usd: 4.69, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-3100", name: "3100 GC", usd: 6.49, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-1525", name: "1525 GC", usd: 8.24, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-6300", name: "6300 GC", usd: 13.05, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-16000", name: "16000 GC", usd: 32.78, game: "Grandmobile" },
  { sku: "grandmobile-grandmobile-32500", name: "32500 GC", usd: 65.93, game: "Grandmobile" },
  { sku: "wor-wor-499", name: "499 W-Gold", usd: 4.79, game: "WOR", needsServer: true },
  { sku: "wor-wor-999", name: "999 W-Gold", usd: 9.57, game: "WOR", needsServer: true },
  { sku: "wor-wor-1999", name: "1999 W-Gold", usd: 19.12, game: "WOR", needsServer: true },
  { sku: "wor-wor-2999", name: "2999 W-Gold", usd: 28.67, game: "WOR", needsServer: true },
  { sku: "wor-wor-4999", name: "4999 W-Gold", usd: 47.77, game: "WOR", needsServer: true },
  { sku: "wor-wor-9999", name: "9999 W-Gold", usd: 95.53, game: "WOR", needsServer: true },
  { sku: "wor-wor-29999", name: "29999 W-Gold", usd: 286.56, game: "WOR", needsServer: true },
  { sku: "wor-wor-59999", name: "59999 W-Gold", usd: 573.11, game: "WOR", needsServer: true },
  { sku: "zepeto-7-zems", name: "7 ZEMS", usd: 0.27, game: "Zepeto" },
  { sku: "zepeto-14-zems", name: "14 ZEMS", usd: 0.53, game: "Zepeto" },
  { sku: "zepeto-4680-coins", name: "4680 Coins", usd: 0.53, game: "Zepeto" },
  { sku: "zepeto-28-zems", name: "28 ZEMS", usd: 1.09, game: "Zepeto" },
  { sku: "zepeto-9700-coins", name: "9700 Coins", usd: 1.57, game: "Zepeto" },
  { sku: "zepeto-58-zems", name: "58 ZEMS", usd: 2.14, game: "Zepeto" },
  { sku: "zepeto-25200-coins", name: "25200 Coins", usd: 3.9, game: "Zepeto" },
  { sku: "zepeto-premium-1m", name: "Premium (1M)", usd: 3.93, game: "Zepeto" },
  { sku: "zepeto-128-zems", name: "128 ZEMS", usd: 4.43, game: "Zepeto" },
  { sku: "zepeto-40700-coins", name: "40700 Coins", usd: 6.3, game: "Zepeto" },
  { sku: "zepeto-323-zems", name: "323 ZEMS", usd: 11.2, game: "Zepeto" },
  { sku: "zepeto-110000-coins", name: "110000 Coins", usd: 16.5, game: "Zepeto" },
  { sku: "zepeto-1000-zems", name: "1000 ZEMS", usd: 33.66, game: "Zepeto" },
  { sku: "zepeto-300000-coins", name: "300000 Coins", usd: 44.83, game: "Zepeto" },
];

let balanceUsd = 50;
const orders = new Map<string, DonixOrder & { externalId: string }>();

let onWebhook: ((body: { event: string; order_id: string; external_id: string; status: string; price: string; currency: string }) => void) | null = null;
export const setMockWebhookHandler = (fn: typeof onWebhook) => {
  onWebhook = fn;
};

export const mockDonix: DonixClient = {
  async ping() {
    return true;
  },
  async balance() {
    return { amount: Math.round(balanceUsd * 100) / 100, currency: "USD" };
  },
  async products() {
    return PRODUCTS;
  },
  async validate(sku, uid, server) {
    await new Promise((r) => setTimeout(r, 400));
    const product = PRODUCTS.find((p) => p.sku === sku);
    if (!product || product.orderable === false) return { ok: false, error: "unavailable" };
    if (product.needsServer && !server) return { ok: false, error: "invalid_server" };
    uid = uid.trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_#.()-]{4,}$/.test(uid.trim())) return { ok: false, error: "invalid_uid" };
    return { ok: true, nickname: /^\d+$/.test(uid) ? `Player_${uid.slice(-4)}` : uid };
  },
  async createOrder(input) {
    const product = PRODUCTS.find((p) => p.sku === input.sku);
    if (!product) throw new DonixError("product_not_found", 404);
    if (product.needsServer && !input.server) throw new DonixError("server_required", 400);
    const cost = Math.round(product.usd * (input.quantity ?? 1) * 100) / 100;
    if (balanceUsd < cost) throw new DonixError("insufficient_balance", 402);
    balanceUsd -= cost;
    const orderId = crypto.randomUUID();
    const order = { orderId, status: "processing" as const, priceUsd: cost, externalId: input.externalId };
    orders.set(orderId, order);
    setTimeout(() => {
      const failed = input.uid.trim().endsWith("0");
      const status = failed ? "failed" : "completed";
      if (failed) balanceUsd += cost;
      orders.set(orderId, { ...order, status });
      onWebhook?.({
        event: `order.${status}`,
        order_id: orderId,
        external_id: input.externalId,
        status,
        price: String(cost),
        currency: "USD",
      });
    }, 5000);
    return { orderId, status: "processing", priceUsd: cost };
  },
  async telegramStarsUsd(stars) {
    return Math.round(stars * 0.017156 * 100) / 100;
  },
  async getOrder(orderId) {
    const o = orders.get(orderId);
    if (!o) throw new DonixError("order_not_found", 404);
    return { orderId: o.orderId, status: o.status, priceUsd: o.priceUsd };
  },
};
