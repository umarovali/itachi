export interface GameDef {
  slug: string;
  title: string;
  skuPrefixes: string[];
  fields: string[];
  noNickname?: boolean;
  nicknameSku?: string;
  servers?: string[];
}

const HOYO_SERVERS = ["america", "europe", "asia", "tw_hk_mo"];

export const GAMES: GameDef[] = [
  { slug: "free-fire", title: "Free Fire", skuPrefixes: ["freefire", "free-fire", "ff-"], fields: ["uid"] },
  { slug: "pubg", title: "PUBG Mobile", skuPrefixes: ["pubg"], fields: ["uid"], nicknameSku: "pubg-60-uc" },
  { slug: "mobile-legends", title: "Mobile Legends", skuPrefixes: ["ml-", "mlbb", "mobile-legends", "mobilelegends"], fields: ["uid", "server"] },
  { slug: "roblox", title: "Roblox", skuPrefixes: ["roblox"], fields: ["uid"] },
  { slug: "genshin-impact", title: "Genshin Impact", skuPrefixes: ["genshin"], fields: ["uid", "server"], servers: HOYO_SERVERS, noNickname: true },
  { slug: "standoff-2", title: "Standoff 2", skuPrefixes: ["standoff", "so2"], fields: ["uid"] },
  { slug: "lords-mobile", title: "Lords Mobile", skuPrefixes: ["lords"], fields: ["uid"], noNickname: true },
  { slug: "steam", title: "Steam", skuPrefixes: ["steam"], fields: ["uid"], noNickname: true },
  { slug: "telegram", title: "Telegram", skuPrefixes: ["telegram"], fields: ["uid"] },
  { slug: "honkai-star-rail", title: "Honkai: Star Rail", skuPrefixes: ["hsr-", "honkai-star-rail"], fields: ["uid", "server"], servers: HOYO_SERVERS, noNickname: true },
  { slug: "zenless-zone-zero", title: "Zenless Zone Zero", skuPrefixes: ["zzz-", "zenless"], fields: ["uid", "server"], servers: HOYO_SERVERS, noNickname: true },
  { slug: "magic-chess", title: "Magic Chess: Go Go (RU)", skuPrefixes: ["magic-chess"], fields: ["uid", "server"] },
  { slug: "where-winds-meet", title: "Where Winds Meet", skuPrefixes: ["where-winds-meet"], fields: ["uid"], noNickname: true },
  { slug: "whiteout-survival", title: "Whiteout Survival", skuPrefixes: ["whiteout"], fields: ["uid"], noNickname: true },
  { slug: "love-and-deepspace", title: "Love and Deepspace", skuPrefixes: ["love-and-deepspace"], fields: ["uid"], noNickname: true },
  { slug: "oxide-survival-island", title: "Oxide Survival Island", skuPrefixes: ["oxide"], fields: ["uid"], noNickname: true },
  { slug: "super-sus", title: "Super Sus (RU)", skuPrefixes: ["super-sus"], fields: ["uid"] },
  { slug: "grandmobile", title: "Grandmobile", skuPrefixes: ["grandmobile"], fields: ["uid"], noNickname: true },
  { slug: "watcher-of-realms", title: "Watcher of Realms", skuPrefixes: ["wor-"], fields: ["uid", "server"] },
  { slug: "zepeto", title: "Zepeto", skuPrefixes: ["zepeto"], fields: ["uid"], noNickname: true },
];

export function normalizeServer(game: GameDef, raw: string): string | null {
  const v = raw.trim();
  if (game.servers) {
    const key = v.toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "");
    return game.servers.includes(key) ? key : null;
  }
  const digits = v.replace(/^\(\s*|\s*\)$/g, "");
  return /^\d{1,10}$/.test(digits) ? digits : null;
}

export function donixPlayer(game: GameDef | undefined, fields: Record<string, string | undefined>): { uid: string; server?: string } {
  const uid = (fields.uid ?? "").trim();
  const raw = (fields.server ?? "").trim();
  if (!game?.fields.includes("server") || !raw) return { uid };
  return { uid, server: normalizeServer(game, raw) ?? raw };
}

export const UNSUPPORTED_SKUS = new Set(["steam-custom"]);
export const UNIT_MAX_CAP = 5000;
export const HIDDEN_GAMES = new Set(["mobile-legends"]);

export const gameBySlug = (slug: string): GameDef | undefined => GAMES.find((g) => g.slug === slug);

export function gameForSku(sku: string, donixGame?: string): GameDef | undefined {
  const s = sku.toLowerCase();
  const g = (donixGame ?? "").toLowerCase().replace(/[\s_]/g, "-");
  const norm = (t: string) => t.toLowerCase().replace(/[\s_]/g, "-");
  return GAMES.find((def) => def.slug === g || norm(def.title) === g) ?? GAMES.find((def) => def.skuPrefixes.some((p) => s.startsWith(p)));
}
