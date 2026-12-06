export interface GameDef {
  slug: string;
  title: string;
  skuPrefixes: string[];
  fields: string[];
}

export const GAMES: GameDef[] = [
  { slug: "free-fire", title: "Free Fire", skuPrefixes: ["freefire", "free-fire", "ff-"], fields: ["uid"] },
  { slug: "pubg", title: "PUBG Mobile", skuPrefixes: ["pubg"], fields: ["uid"] },
  { slug: "mobile-legends", title: "Mobile Legends", skuPrefixes: ["ml-", "mlbb", "mobile-legends", "mobilelegends"], fields: ["uid", "server"] },
  { slug: "roblox", title: "Roblox", skuPrefixes: ["roblox"], fields: ["uid"] },
  { slug: "genshin-impact", title: "Genshin Impact", skuPrefixes: ["genshin"], fields: ["uid", "server"] },
  { slug: "standoff-2", title: "Standoff 2", skuPrefixes: ["standoff", "so2"], fields: ["uid"] },
  { slug: "lords-mobile", title: "Lords Mobile", skuPrefixes: ["lords"], fields: ["uid"] },
  { slug: "steam", title: "Steam", skuPrefixes: ["steam"], fields: ["uid"] },
  { slug: "telegram", title: "Telegram", skuPrefixes: ["telegram"], fields: ["uid"] },
];

export function donixPlayerId(game: string, fields: Record<string, string | undefined>): string {
  const uid = (fields.uid ?? "").trim();
  const zone = (fields.server ?? "").trim().replace(/^\(|\)$/g, "");
  if (game === "mobile-legends" && zone) return `${uid}(${zone})`;
  return uid;
}

export const UNSUPPORTED_SKUS = new Set(["steam-custom"]);
export const UNIT_MAX_CAP = 5000;
export const HIDDEN_GAMES = new Set(["mobile-legends"]);

export const gameBySlug = (slug: string): GameDef | undefined => GAMES.find((g) => g.slug === slug);

export function gameForSku(sku: string, donixGame?: string): GameDef | undefined {
  const s = sku.toLowerCase();
  const g = (donixGame ?? "").toLowerCase().replace(/[\s_]/g, "-");
  const norm = (t: string) => t.toLowerCase().replace(/[\s_]/g, "-");
  return GAMES.find((def) => def.slug === g || norm(def.title) === g || def.skuPrefixes.some((p) => s.startsWith(p)));
}
