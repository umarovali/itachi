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

  { sku: "ml-55", name: "55 алмазов", usd: 0.82 },
  { sku: "ml-165", name: "165 алмазов", usd: 2.4 },
  { sku: "ml-275", name: "275 алмазов", usd: 3.9 },
  { sku: "ml-565", name: "565 алмазов", usd: 7.8 },
  { sku: "ml-1155", name: "1155 алмазов", usd: 15.6 },
  { sku: "ml-weekly", name: "Weekly Diamond Pass", usd: 1.45 },

  { sku: "roblox-50", name: "50 Robux", usd: 1.08 },
  { sku: "roblox-100", name: "100 Robux", usd: 1.95 },
  { sku: "roblox-400", name: "400 Robux", usd: 5.4 },
  { sku: "roblox-800", name: "800 Robux", usd: 10.2 },
  { sku: "roblox-1700", name: "1700 Robux", usd: 20.5 },

  { sku: "genshin-60", name: "60 кристаллов", usd: 1.0 },
  { sku: "genshin-330", name: "330 кристаллов", usd: 4.9 },
  { sku: "genshin-1090", name: "1090 кристаллов", usd: 14.8 },
  { sku: "genshin-2240", name: "2240 кристаллов", usd: 29.5 },
  { sku: "genshin-welkin", name: "Welkin Moon", usd: 4.9 },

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
  async validate(_sku, uid) {
    await new Promise((r) => setTimeout(r, 400));
    uid = uid.trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_#.()-]{4,}$/.test(uid.trim())) return { ok: false, error: "invalid_uid" };
    return { ok: true, nickname: /^\d+$/.test(uid) ? `Player_${uid.slice(-4)}` : uid };
  },
  async createOrder(input) {
    const product = PRODUCTS.find((p) => p.sku === input.sku);
    if (!product) throw new DonixError("product_not_found", 404);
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
