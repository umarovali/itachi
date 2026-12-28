export const GAME_TITLES: Record<string, string> = {
  "free-fire": "Free Fire",
  pubg: "PUBG Mobile",
  "mobile-legends": "Mobile Legends",
  roblox: "Roblox",
  "genshin-impact": "Genshin Impact",
  "standoff-2": "Standoff 2",
  "lords-mobile": "Lords Mobile",
  steam: "Steam",
  telegram: "Telegram",
  "honkai-star-rail": "Honkai: Star Rail",
  "zenless-zone-zero": "Zenless Zone Zero",
  "magic-chess": "Magic Chess: Go Go (RU)",
  "where-winds-meet": "Where Winds Meet",
  "whiteout-survival": "Whiteout Survival",
  "love-and-deepspace": "Love and Deepspace",
  "oxide-survival-island": "Oxide: Survival Island",
  "super-sus": "Super Sus (RU)",
  grandmobile: "Grand Mobile",
  "watcher-of-realms": "Watcher of Realms",
  zepeto: "ZEPETO",
};

export type Role = "superadmin" | "admin";

export interface Me {
  tgId: number;
  name: string | null;
  role: Role;
}

export interface Promo {
  code: string;
  percent: number;
  maxUses: number | null;
  used: number;
  active: boolean;
  createdAt: string;
}

export interface AdminProduct {
  sku: string;
  game: string;
  name: string;
  type: string;
  usd: number;
  costKgs: number;
  autoPriceKgs: number;
  priceOverrideKgs: number | null;
  priceKgs: number;
  salePriceKgs: number | null;
  saleUntil: string | null;
  saleActive: boolean;
  unit: { min: number; max: number; costPerUnitKgs: number } | null;
}

export interface ProductsData {
  markupPercent: number;
  kgsPerUsd: number;
  products: AdminProduct[];
}

export interface AdminReview {
  id: number;
  orderId: string;
  game: string;
  productName: string;
  name: string;
  rating: number;
  text: string;
  hidden: boolean;
  createdAt: string;
}

export type RawStatus =
  | "awaiting_payment"
  | "payment_check"
  | "confirmed"
  | "sending"
  | "processing"
  | "completed"
  | "failed"
  | "refunded"
  | "customer_refunded"
  | "rejected"
  | "expired";

export interface AdminOrder {
  id: string;
  rawStatus: RawStatus;
  game: string;
  productName: string;
  fields: Record<string, string>;
  nickname: string | null;
  amount: number;
  basePrice: number;
  discountPercent: number;
  promoCode: string | null;
  displayCurrency: string;
  telegram: string;
  sku: string;
  costUsd: number;
  senderName: string | null;
  payMethod: string | null;
  donixOrderId: string | null;
  error: string | null;
  hasReceipt: boolean;
  receiptKind: "image" | "pdf" | null;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  confirmedAt: string | null;
  finishedAt: string | null;
}

export interface Summary {
  donixMode: "test" | "live";
  balance: { amount: number; currency: string } | null;
  markupPercent: number;
  rates: Record<string, number>;
  today: { orders: number; revenue: number; costUsd: number; profit: number };
  counts: Partial<Record<RawStatus, number>>;
}

export interface AnalyticsTotals {
  orders: number;
  revenue: number;
  profit: number;
  costKgs: number;
  discount: number;
  avgCheck: number;
}

export interface AnalyticsRow {
  orders: number;
  revenue: number;
  profit: number;
}

export interface Analytics {
  kgsPerUsd: number;
  totals: AnalyticsTotals;
  previous: AnalyticsTotals | null;
  series: (AnalyticsRow & { bucket: string })[];
  games: (AnalyticsRow & { game: string })[];
  products: (AnalyticsRow & { sku: string; game: string; name: string })[];
  outcomes: Partial<Record<RawStatus, number>>;
  promos: { code: string; orders: number; discount: number }[];
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/admin${path}`, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Нет связи с сервером", 0);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new ApiError(data?.error ?? `Ошибка ${res.status}`, res.status);
  return data as T;
}

export const api = {
  me: () => request<Me>("/auth/me"),
  loginStart: () => request<{ requestId: string; botUrl: string; expiresInSec: number }>("/auth/start", {}),
  loginPoll: (requestId: string) => request<{ status: "pending" | "approved" | "rejected" | "expired" }>("/auth/poll", { requestId }),
  logout: () => request<{ ok: true }>("/auth/logout", {}),
  summary: () => request<Summary>("/summary"),
  analytics: (p: { from: string | null; to: string | null }) => {
    const q = new URLSearchParams({ tz: String(-new Date().getTimezoneOffset()) });
    if (p.from) q.set("from", p.from);
    if (p.to) q.set("to", p.to);
    return request<Analytics>(`/analytics?${q}`);
  },
  orders: (status: string, q: string) => request<AdminOrder[]>(`/orders?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`),
  action: (id: string, action: "confirm" | "reject" | "retry" | "refund") => request<AdminOrder>(`/orders/${encodeURIComponent(id)}/${action}`, {}),
  promos: () => request<Promo[]>("/promos"),
  savePromo: (p: { code: string; percent: number; maxUses: number | null }) => request<Promo>("/promos", p),
  setPromoActive: (code: string, active: boolean) => request<Promo>(`/promos/${encodeURIComponent(code)}/active`, { active }),
  deletePromo: (code: string) => request<{ ok: true }>(`/promos/${encodeURIComponent(code)}/delete`, {}),
  products: () => request<ProductsData>("/products"),
  setPrice: (sku: string, priceKgs: number | null) => request<AdminProduct>(`/products/${encodeURIComponent(sku)}/price`, { priceKgs }),
  setSale: (sku: string, salePriceKgs: number | null, saleUntil: string | null) =>
    request<AdminProduct>(`/products/${encodeURIComponent(sku)}/sale`, { salePriceKgs, saleUntil }),
  reviews: () => request<AdminReview[]>("/reviews"),
  setReviewHidden: (id: number, hidden: boolean) => request<AdminReview>(`/reviews/${id}/hidden`, { hidden }),
  deleteReview: (id: number) => request<{ ok: true }>(`/reviews/${id}/delete`, {}),
  setMarkup: (percent: number) => request<{ markupPercent: number }>("/markup", { percent }),
  receiptUrl: (id: string) => `/api/admin/orders/${encodeURIComponent(id)}/receipt`,
};
