export type Accent = "crimson" | "aqua" | "gold" | "emerald" | "amber" | "orange";

export interface FieldOption {
  value: string;
  label: string;
}

export interface PlayerField {
  key: string;
  label: string;
  placeholder: string;
  options?: FieldOption[];
}

export interface Game {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  accent: Accent;
  iconUrl: string;
  noCover?: boolean; // нет обложки web/public/covers/<slug>.webp и фото web/public/banners/<slug>.webp — показываем иконку и кристаллы
  groupLabels: Record<string, string>;
  fields: PlayerField[];
  minAge?: number;
}

const HOYO_SERVERS: FieldOption[] = [
  { value: "asia", label: "Asia" },
  { value: "europe", label: "Europe" },
  { value: "america", label: "America" },
  { value: "tw_hk_mo", label: "TW, HK, MO" },
];

export const games: Game[] = [
  {
    slug: "free-fire",
    title: "Free Fire",
    shortTitle: "FREE FIRE",
    description: "Алмазы, недельные и месячные ваучеры — быстрое пополнение по UID.",
    accent: "crimson",
    iconUrl: "https://play-lh.googleusercontent.com/cK-U0_B9GrnSy26SNISDuvU_hL4VggyqJ1J5V2oiuyVEfiGo7fzegdBjk0ejXPg3PKK5sPwumdLBbWv8KkBKLQ%3Dw240-h480",
    groupLabels: { diamond: "Алмазы", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "UID Free Fire", placeholder: "Например: 1234567890" }],
  },
  {
    slug: "pubg",
    title: "PUBG Mobile",
    shortTitle: "PUBG",
    description: "UC для PUBG Mobile — быстрое пополнение по игровому ID.",
    accent: "amber",
    iconUrl: "https://play-lh.googleusercontent.com/upQsWd8PLFeUUjeR8Bhix73eTVSl1Vdijn8WEmq35Iouy3R0xQ_ewh1yJXOnX_0-_1Q%3Dw240-h480",
    groupLabels: { uc: "UC", wow: "WOW Coins", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "UID PUBG Mobile", placeholder: "Например: 5123456789" }],
  },
  {
    slug: "mobile-legends",
    noCover: true,
    title: "Mobile Legends",
    shortTitle: "MOBILE LEGENDS",
    description: "Алмазы и игровые наборы. Нужны ID игрока и ID сервера.",
    accent: "gold",
    iconUrl: "https://play-lh.googleusercontent.com/MztmLpB1-_eFbHnqNzzvzl5zjiOH2BEb0D71uBxZYf_4BEmW3QEPWODhRtyqY7Qz4wRLwQ--Rg1RAjOFqtHSs-o%3Dw240-h480",
    groupLabels: { diamond: "Алмазы", voucher: "Наборы и подписки" },
    fields: [
      { key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" },
      { key: "server", label: "ID сервера", placeholder: "Например: 1234" },
    ],
  },
  {
    slug: "roblox",
    title: "Roblox",
    shortTitle: "ROBLOX",
    description: "Robux любым объёмом — от стартовых пакетов до крупных пополнений.",
    accent: "emerald",
    iconUrl: "https://play-lh.googleusercontent.com/QqZj22aXblAyYDxLQw-Gg0ycW0QkKhrDnwqgERZU9BMRXZnMlgXfq-94sikG5mEpt_I0lzZxcUzfLblmQgwYzUE%3Dw240-h480",
    groupLabels: { robux: "Robux" },
    fields: [{ key: "uid", label: "Никнейм Roblox", placeholder: "Например: FaaPlayer228" }],
    minAge: 16,
  },
  {
    slug: "genshin-impact",
    title: "Genshin Impact",
    shortTitle: "GENSHIN IMPACT",
    description: "Кристаллы Сотворения для Genshin Impact с выбором региона.",
    accent: "aqua",
    iconUrl: "https://play-lh.googleusercontent.com/PQEqjOxr-3uZaNHmWoQinLVQQ9fbSegMKXmqgFm5nGgagqC2REH-1er3BguYStWbH3YStijj5WH1DDlwPh2ehw%3Dw240-h480",
    groupLabels: { crystal: "Кристаллы Сотворения", voucher: "Наборы и подписки" },
    fields: [
      { key: "uid", label: "UID Genshin Impact", placeholder: "Например: 800000000" },
      { key: "server", label: "Сервер", placeholder: "", options: HOYO_SERVERS },
    ],
  },
  {
    slug: "standoff-2",
    title: "Standoff 2",
    shortTitle: "STANDOFF 2",
    description: "Gold для Standoff 2 — быстрое пополнение по ID игрока.",
    accent: "orange",
    iconUrl: "https://play-lh.googleusercontent.com/uAfkyiLUpCY5pk4J5hKGb03q3afDOybzE3F25c6rbBTWaEtvhm6-qLTuO5LhLvnSIuHljRxXA7P6MH_6mAdy3w%3Dw240-h480",
    groupLabels: { gold: "Gold", dice: "Dice", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "ID игрока Standoff 2", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "lords-mobile",
    title: "Lords Mobile",
    shortTitle: "LORDS MOBILE",
    description: "Алмазы и пропуска для Lords Mobile — пополнение по ID игрока.",
    accent: "gold",
    iconUrl: "/games/lords-mobile.png",
    groupLabels: { diamond: "Алмазы", voucher: "Пропуска" },
    fields: [{ key: "uid", label: "ID игрока Lords Mobile", placeholder: "Например: 123456789" }],
  },
  {
    slug: "steam",
    title: "Steam",
    shortTitle: "STEAM",
    description: "Пополнение кошелька Steam в долларах по логину аккаунта.",
    accent: "aqua",
    iconUrl: "https://play-lh.googleusercontent.com/E_x2GPSJakCdUYfECBptVyFoVnC4BxIPy3K4OdbwNyEtEJkRAY_J-Lo_Ltiybq6LiJ_aZCIzvqLv5h4Fbk91=w240-h480",
    groupLabels: { wallet: "Пополнение кошелька" },
    fields: [{ key: "uid", label: "Логин Steam", placeholder: "Логин для входа, не ник в профиле" }],
  },
  {
    slug: "telegram",
    title: "Telegram",
    shortTitle: "TELEGRAM",
    description: "Telegram Stars от 50 до 5 000 и Telegram Premium на 3, 6 или 12 месяцев — по username.",
    accent: "aqua",
    iconUrl: "https://play-lh.googleusercontent.com/PyZ3akMGXPV0tKKirKNwfO--PSQW3FHR6rD_H9mAaukZ8LiHyYFuBLeU8UZ2ok6r5SP79-3prkfybWKh98AZAD0=w240-h480",
    groupLabels: { stars: "Telegram Stars", premium: "Telegram Premium" },
    fields: [{ key: "uid", label: "Username в Telegram", placeholder: "@username" }],
  },
  {
    slug: "honkai-star-rail",
    title: "Honkai: Star Rail",
    shortTitle: "HONKAI: STAR RAIL",
    description: "Oneiric Shard и пропуск снабжения для Honkai: Star Rail — по UID и серверу.",
    accent: "aqua",
    iconUrl: "/games/honkai-star-rail.webp",
    groupLabels: { shard: "Oneiric Shard", voucher: "Наборы и подписки" },
    fields: [
      { key: "uid", label: "UID Honkai: Star Rail", placeholder: "Введи ID игрока" },
      { key: "server", label: "Сервер", placeholder: "", options: HOYO_SERVERS },
    ],
  },
  {
    slug: "zenless-zone-zero",
    title: "Zenless Zone Zero",
    shortTitle: "ZENLESS ZONE ZERO",
    description: "Монохромы и членство Inter-Knot для Zenless Zone Zero — по UID и серверу.",
    accent: "orange",
    iconUrl: "/games/zenless-zone-zero.webp",
    groupLabels: { monochrome: "Монохромы", voucher: "Наборы и подписки" },
    fields: [
      { key: "uid", label: "UID Zenless Zone Zero", placeholder: "Введи ID игрока" },
      { key: "server", label: "Сервер", placeholder: "", options: HOYO_SERVERS },
    ],
  },
  {
    slug: "magic-chess",
    title: "Magic Chess: Go Go (RU)",
    shortTitle: "MAGIC CHESS",
    description: "Алмазы и недельный пропуск для Magic Chess: Go Go, российская версия. Нужны ID игрока и Zone ID.",
    accent: "aqua",
    iconUrl: "/games/magic-chess.webp",
    groupLabels: { diamond: "Алмазы", voucher: "Наборы и подписки" },
    fields: [
      { key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" },
      { key: "server", label: "Zone ID", placeholder: "Цифры в скобках после ID" },
    ],
  },
  {
    slug: "where-winds-meet",
    title: "Where Winds Meet",
    shortTitle: "WHERE WINDS MEET",
    description: "Echo Beads и боевые пропуска для Where Winds Meet — по ID игрока.",
    accent: "gold",
    iconUrl: "/games/where-winds-meet.webp",
    groupLabels: { beads: "Echo Beads", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "whiteout-survival",
    title: "Whiteout Survival",
    shortTitle: "WHITEOUT SURVIVAL",
    description: "Frost Stars для Whiteout Survival — пополнение по ID игрока.",
    accent: "aqua",
    iconUrl: "/games/whiteout-survival.webp",
    groupLabels: { frost: "Frost Stars" },
    fields: [{ key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "love-and-deepspace",
    title: "Love and Deepspace",
    shortTitle: "LOVE AND DEEPSPACE",
    description: "Кристаллы, алмазы и наборы для Love and Deepspace — по ID игрока.",
    accent: "crimson",
    iconUrl: "/games/love-and-deepspace.webp",
    groupLabels: { crystal: "Кристаллы", diamond: "Алмазы", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "oxide-survival-island",
    title: "Oxide: Survival Island",
    shortTitle: "OXIDE",
    description: "Монеты с бонусом и BP Coins для Oxide: Survival Island — по ID игрока.",
    accent: "crimson",
    iconUrl: "/games/oxide-survival-island.webp",
    groupLabels: { coins: "Монеты", bp: "BP Coins", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "super-sus",
    title: "Super Sus (RU)",
    shortTitle: "SUPER SUS",
    description: "Goldstar, карты и пропуска для Super Sus, российская версия — по ID игрока.",
    accent: "amber",
    iconUrl: "/games/super-sus.webp",
    groupLabels: { goldstar: "Goldstar", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "grandmobile",
    title: "Grand Mobile",
    shortTitle: "GRAND MOBILE",
    description: "GC для Grand Mobile — пополнение по ID игрока.",
    accent: "gold",
    iconUrl: "/games/grandmobile.webp",
    groupLabels: { gc: "GC" },
    fields: [{ key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" }],
  },
  {
    slug: "watcher-of-realms",
    title: "Watcher of Realms",
    shortTitle: "WATCHER OF REALMS",
    description: "W-Gold для Watcher of Realms. Нужны ID игрока и номер сервера.",
    accent: "crimson",
    iconUrl: "/games/watcher-of-realms.webp",
    groupLabels: { wgold: "W-Gold" },
    fields: [
      { key: "uid", label: "ID игрока", placeholder: "Введи ID игрока" },
      { key: "server", label: "Номер сервера", placeholder: "Только цифры, из профиля персонажа" },
    ],
  },
  {
    slug: "zepeto",
    title: "ZEPETO",
    shortTitle: "ZEPETO",
    description: "ZEMS, монеты и Premium для ZEPETO — по ID из профиля.",
    accent: "crimson",
    iconUrl: "/games/zepeto.webp",
    groupLabels: { zems: "ZEMS", coins: "Монеты", voucher: "Наборы и подписки" },
    fields: [{ key: "uid", label: "ID ZEPETO", placeholder: "Введи ID игрока" }],
  },
];

export const fieldText = (field: PlayerField, value: string | undefined): string =>
  field.options?.find((o) => o.value === value)?.label ?? value ?? "";

export const findGame = (slug: string | undefined): Game | undefined => games.find((g) => g.slug === slug);
