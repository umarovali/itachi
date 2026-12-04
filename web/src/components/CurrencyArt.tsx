import { useId, type ReactNode } from "react";

// Плитки товаров: у каждой игры своя валюта на своём фоне.
// Чем больше пакет, тем больше предметов в пирамиде и ярче лучи за ней.
// Всё нарисовано SVG: грани с градиентами, блики и мягкие тени — без картинок-файлов.

export type CurrencyKind = "ff" | "uc" | "ml" | "robux" | "genesis" | "gold";
export type TicketKind = "lite" | "week" | "month" | "welkin" | "pass";

interface Theme {
  bg: [string, string, string]; // центр свечения, середина, края
  ray: string;
}

export const THEMES: Record<string, Theme> = {
  "free-fire": { bg: ["#c04a96", "#7a2462", "#3d0f30"], ray: "#ff9ad6" },
  pubg: { bg: ["#d29a2c", "#8a5410", "#3a2004"], ray: "#ffd98a" },
  "mobile-legends": { bg: ["#7d5cf0", "#45259e", "#1c0d4a"], ray: "#c9b6ff" },
  roblox: { bg: ["#38b873", "#17703f", "#072a17"], ray: "#9cf3c2" },
  "genshin-impact": { bg: ["#2f8ea6", "#155366", "#071f2a"], ray: "#a6ecff" },
  "standoff-2": { bg: ["#cf7a26", "#7c3d0c", "#2e1403"], ray: "#ffc98a" },
};

const KIND_OF_GAME: Record<string, CurrencyKind> = {
  "free-fire": "ff",
  pubg: "uc",
  "mobile-legends": "ml",
  roblox: "robux",
  "genshin-impact": "genesis",
  "standoff-2": "gold",
};
export const currencyOf = (game: string): CurrencyKind => KIND_OF_GAME[game] ?? "ml";

// ---------- предметы (каждый в квадрате 100×100, низ около y=96) ----------

function Diamond({ p }: { p: string }) {
  // огранка «бриллиант»: корона из 5 граней и павильон из 3
  return (
    <g>
      <polygon points="4,44 24,24 36,44" fill={`url(#${p}d1)`} />
      <polygon points="24,24 50,24 36,44" fill={`url(#${p}d2)`} />
      <polygon points="36,44 50,24 64,44" fill={`url(#${p}d3)`} />
      <polygon points="50,24 76,24 64,44" fill={`url(#${p}d2)`} />
      <polygon points="64,44 76,24 96,44" fill={`url(#${p}d4)`} />
      <polygon points="4,44 36,44 50,94" fill={`url(#${p}d5)`} />
      <polygon points="36,44 64,44 50,94" fill={`url(#${p}d6)`} />
      <polygon points="64,44 96,44 50,94" fill={`url(#${p}d7)`} />
      <polyline points="4,44 96,44" stroke="#e8fbff" strokeOpacity=".7" strokeWidth="1.2" />
      <polygon points="4,44 24,24 76,24 96,44 50,94" fill="none" stroke="#dff6ff" strokeOpacity=".55" strokeWidth="1.2" strokeLinejoin="round" />
      <polygon points="27,27 40,27 31,40" fill="#fff" opacity=".75" />
      <path d="M38 50 L46 50 L50 78 Z" fill="#fff" opacity=".35" />
    </g>
  );
}

function MlGem({ p }: { p: string }) {
  // кристалл-кубик с заострённой верхушкой
  return (
    <g>
      <polygon points="50,6 84,30 50,48 16,30" fill={`url(#${p}m1)`} />
      <polygon points="16,30 50,48 50,96 16,76" fill={`url(#${p}m2)`} />
      <polygon points="50,48 84,30 84,76 50,96" fill={`url(#${p}m3)`} />
      <polygon points="50,6 84,30 50,48 16,30" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" strokeLinejoin="round" />
      <polyline points="50,48 50,96" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" />
      <polygon points="50,12 70,26 50,22 30,26" fill="#fff" opacity=".55" />
      <polygon points="20,36 26,39 26,70 20,67" fill="#fff" opacity=".3" />
    </g>
  );
}

function Genesis({ p }: { p: string }) {
  // вытянутый шестигранный кристалл
  return (
    <g>
      <polygon points="50,2 28,24 50,32" fill={`url(#${p}g1)`} />
      <polygon points="50,2 72,24 50,32" fill={`url(#${p}g2)`} />
      <polygon points="28,24 50,32 50,98 28,88" fill={`url(#${p}g3)`} />
      <polygon points="50,32 72,24 72,88 50,98" fill={`url(#${p}g4)`} />
      <polygon points="50,2 72,24 72,88 50,98 28,88 28,24" fill="none" stroke="#f3e9ff" strokeOpacity=".55" strokeWidth="1.2" strokeLinejoin="round" />
      <polyline points="28,24 50,32 72,24" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" />
      <polygon points="33,30 38,32 38,82 33,80" fill="#fff" opacity=".4" />
      <polygon points="50,7 40,19 46,22" fill="#fff" opacity=".6" />
    </g>
  );
}

function Coins({ p, kind }: { p: string; kind: "uc" | "robux" }) {
  // стопка из трёх монет: металлический торец, рифлёный край, выпуклый аверс с эмблемой
  const coin = (y: number, top: boolean) => (
    <g key={y}>
      <path d={`M8 ${y} v9 a42 13 0 0 0 84 0 v-9`} fill={`url(#${p}cs)`} />
      <path d={`M8 ${y} v9 a42 13 0 0 0 84 0 v-9`} fill={`url(#${p}ridge)`} opacity=".35" />
      <ellipse cx="50" cy={y} rx="42" ry="13" fill={`url(#${p}ct)`} />
      {top && (
        <>
          <ellipse cx="50" cy={y} rx="34" ry="10" fill="none" stroke={`url(#${p}rim)`} strokeWidth="2.4" />
          {kind === "uc" ? (
            <text x="50" y={y + 4.2} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="13" fill={`url(#${p}emb)`} transform={`translate(50 ${y}) scale(1 .78) translate(-50 ${-y})`}>
              UC
            </text>
          ) : (
            <g transform={`translate(50 ${y}) scale(1 .3)`}>
              <rect x="-11" y="-11" width="22" height="22" rx="3" transform="rotate(15)" fill={`url(#${p}emb)`} />
              <rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(15)" fill={`url(#${p}ct)`} />
            </g>
          )}
          <path d={`M20 ${y - 5} a34 10 0 0 1 40 -6`} stroke="#fff" strokeOpacity=".65" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      )}
    </g>
  );
  return <g>{[78, 64, 50].map((y, i) => coin(y, i === 2))}</g>;
}

function GoldBar({ p }: { p: string }) {
  // слиток: верхняя грань, передняя трапеция и боковины
  return (
    <g>
      <polygon points="12,80 26,52 74,52 88,80" fill={`url(#${p}b2)`} />
      <polygon points="26,52 32,38 68,38 74,52" fill={`url(#${p}b1)`} />
      <polygon points="74,52 68,38 76,42 88,80" fill={`url(#${p}b3)`} opacity=".9" />
      <polygon points="12,80 26,52 32,38 24,42" fill={`url(#${p}b4)`} opacity=".9" />
      <polygon points="26,52 32,38 68,38 74,52" fill="none" stroke="#fff6c8" strokeOpacity=".8" strokeWidth="1" />
      <polygon points="34,41 52,41 50,48 30,48" fill="#fff" opacity=".55" />
      <rect x="30" y="62" width="40" height="7" rx="2" fill="#000" opacity=".1" />
    </g>
  );
}

const ITEM: Record<CurrencyKind, (p: string) => ReactNode> = {
  ff: (p) => <Diamond p={p} />,
  ml: (p) => <MlGem p={p} />,
  genesis: (p) => <Genesis p={p} />,
  uc: (p) => <Coins p={p} kind="uc" />,
  robux: (p) => <Coins p={p} kind="robux" />,
  gold: (p) => <GoldBar p={p} />,
};

// градиенты предметов: [id, stops, направление]
type Grad = [string, string[], [number, number, number, number]?];
const DOWN: [number, number, number, number] = [0, 0, 0, 1];
const DIAG: [number, number, number, number] = [0, 0, 1, 1];

const GRADS: Record<CurrencyKind, Grad[]> = {
  ff: [
    ["d1", ["#bff0ff", "#5cc8ff"], DIAG],
    ["d2", ["#e6fbff", "#8ad9ff"], DOWN],
    ["d3", ["#ffffff", "#a8e6ff"], DOWN],
    ["d4", ["#7fd6ff", "#2a8fe6"], DIAG],
    ["d5", ["#5ac4ff", "#1665c9"], DOWN],
    ["d6", ["#9fe4ff", "#2b86e0"], DOWN],
    ["d7", ["#2f8fe8", "#0b3f94"], DOWN],
  ],
  ml: [
    ["m1", ["#f1e6ff", "#c3a1ff"], DIAG],
    ["m2", ["#b48cff", "#6a37d6"], DOWN],
    ["m3", ["#7a49e0", "#3b1690"], DOWN],
  ],
  genesis: [
    ["g1", ["#f5eaff", "#c79cff"], DIAG],
    ["g2", ["#d5b3ff", "#9a63f0"], DIAG],
    ["g3", ["#c49aff", "#8a4ff0", "#7a3fe0"], DOWN],
    ["g4", ["#8d55ec", "#5a24b8", "#4a1a9e"], DOWN],
  ],
  uc: [
    ["ct", ["#fff1b0", "#f5c542", "#d89a16"], DIAG],
    ["cs", ["#b87510", "#f6c74a", "#a3640a", "#e9b23a", "#8a5206"], [0, 0, 1, 0]],
    ["rim", ["#fff6cf", "#b47a12"], DOWN],
    ["emb", ["#a1660b", "#6e4206"], DOWN],
  ],
  robux: [
    ["ct", ["#c9ffe2", "#4fd48c", "#1f9a58"], DIAG],
    ["cs", ["#11683a", "#57d896", "#0f5e34", "#43c27f", "#0b4a28"], [0, 0, 1, 0]],
    ["rim", ["#e6fff1", "#1b8a4e"], DOWN],
    ["emb", ["#0f6a39", "#084524"], DOWN],
  ],
  gold: [
    ["b1", ["#fff7c2", "#ffd84f", "#f0b21c"], DIAG],
    ["b2", ["#f9c53a", "#d8930f", "#a8670a"], DOWN],
    ["b3", ["#c47e0c", "#7c4606"], DOWN],
    ["b4", ["#e9a821", "#9e5e08"], DOWN],
  ],
};

function Defs({ p, kind, theme }: { p: string; kind: CurrencyKind | null; theme: Theme }) {
  return (
    <defs>
      <radialGradient id={`${p}bg`} cx="50%" cy="44%" r="75%">
        <stop offset="0" stopColor={theme.bg[0]} />
        <stop offset=".55" stopColor={theme.bg[1]} />
        <stop offset="1" stopColor={theme.bg[2]} />
      </radialGradient>
      <radialGradient id={`${p}ray`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor={theme.ray} stopOpacity=".55" />
        <stop offset="1" stopColor={theme.ray} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${p}sh`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#000" stopOpacity=".55" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${p}ridge`} x1="0" y1="0" x2="1" y2="0" spreadMethod="repeat" gradientTransform="scale(.04 1)">
        <stop offset="0" stopColor="#000" />
        <stop offset=".5" stopColor="#fff" />
        <stop offset="1" stopColor="#000" />
      </linearGradient>
      <filter id={`${p}drop`} x="-20%" y="-20%" width="140%" height="150%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000" floodOpacity=".35" />
      </filter>
      <filter id={`${p}glow`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="14" />
      </filter>
      {kind &&
        GRADS[kind].map(([id, stops, dir = DOWN]) => (
          <linearGradient key={id} id={p + id} x1={dir[0]} y1={dir[1]} x2={dir[2]} y2={dir[3]}>
            {stops.map((c, i) => (
              <stop key={i} offset={stops.length === 1 ? 0 : i / (stops.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
    </defs>
  );
}

// искорки по фону: [x, y, размер]
const SPARKS: [number, number, number][] = [
  [62, 54, 3], [340, 48, 7], [312, 92, 2.5], [92, 120, 2], [360, 150, 2.5], [40, 196, 2], [120, 38, 2], [276, 30, 2],
];

function Backdrop({ p, rays }: { p: string; rays: number }) {
  return (
    <>
      <rect width="400" height="300" fill={`url(#${p}bg)`} />
      {rays > 0 && (
        <g opacity={0.25 + rays * 0.12}>
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d="M200 150 L190 -260 L210 -260 Z" transform={`rotate(${i * (360 / 14)} 200 150)`} fill={`url(#${p}ray)`} />
          ))}
        </g>
      )}
      <ellipse cx="200" cy="140" rx="120" ry="90" fill="#fff" opacity=".08" filter={`url(#${p}glow)`} />
      {SPARKS.map(([x, y, s], i) =>
        s > 4 ? (
          <path key={i} d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`} fill="#fff" opacity=".9" />
        ) : (
          <circle key={i} cx={x} cy={y} r={s / 2} fill="#fff" opacity=".7" />
        ),
      )}
    </>
  );
}

const useP = () => "ca" + useId().replace(/[^a-zA-Z0-9]/g, "");

/** Плитка с валютой: level 1…6 — размер пакета */
export function CurrencyArt({ game, level }: { game: string; level: number }) {
  const p = useP();
  const kind = currencyOf(game);
  const theme = THEMES[game] ?? THEMES["mobile-legends"]!;
  const rows = Math.max(1, Math.min(6, level));
  // пирамида: в i-й строке сверху i+1 предмет
  const w = Math.min(kind === "gold" ? 190 : 165, (kind === "gold" ? 380 : 345) / (rows * 0.86 + 0.15));
  const stepX = w * 0.86;
  const stepY = w * (kind === "uc" || kind === "robux" ? 0.36 : kind === "gold" ? 0.3 : 0.4);
  const bottom = kind === "gold" ? 256 : 262;
  const items: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const n = r + 1;
    const y = bottom - w * (kind === "gold" ? 0.8 : 0.96) - (rows - 1 - r) * stepY;
    for (let i = 0; i < n; i++) {
      const x = 200 - ((n - 1) * stepX) / 2 + i * stepX - w / 2;
      items.push(
        <g key={`${r}-${i}`} transform={`translate(${x} ${y}) scale(${w / 100})`} filter={`url(#${p}drop)`}>
          {ITEM[kind](p)}
        </g>,
      );
    }
  }
  const baseW = rows * stepX + w * 0.2;
  return (
    <svg className="currency-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Defs p={p} kind={kind} theme={theme} />
      <Backdrop p={p} rays={rows >= 3 ? rows - 2 : 0} />
      <ellipse cx="200" cy={bottom + 2} rx={baseW / 2 + 14} ry={12 + rows} fill={`url(#${p}sh)`} />
      <g className="currency-art__pile">{items}</g>
    </svg>
  );
}

const TICKETS: Record<TicketKind, { label: string; face: [string, string]; edge: string; ink: string }> = {
  lite: { label: "LITE", face: ["#f4f5fb", "#c9cbd8"], edge: "#9a9db0", ink: "#4a4d63" },
  week: { label: "WEEK", face: ["#b79bff", "#7d55f0"], edge: "#5a33c9", ink: "#ffffff" },
  month: { label: "MONTH", face: ["#ffe27a", "#f2b01e"], edge: "#c9860a", ink: "#5a3a02" },
  welkin: { label: "WELKIN", face: ["#a6e9ff", "#3aa9d8"], edge: "#1f7aa8", ink: "#ffffff" },
  pass: { label: "PASS", face: ["#9ff5c8", "#2fbf7d"], edge: "#1d8a57", ink: "#ffffff" },
};

/** Плитка набора или подписки: билет с подписью и значком валюты игры */
export function TicketArt({ game, kind }: { game: string; kind: TicketKind }) {
  const p = useP();
  const theme = THEMES[game] ?? THEMES["mobile-legends"]!;
  const cur = currencyOf(game);
  const t = TICKETS[kind];
  const ticket = (fill: string, stroke?: string) => (
    <path
      d="M0 14 a14 14 0 0 1 14 -14 h232 a14 14 0 0 1 14 14 v28 a16 16 0 0 0 0 32 v28 a14 14 0 0 1 -14 14 h-232 a14 14 0 0 1 -14 -14 v-28 a16 16 0 0 0 0 -32 z"
      fill={fill}
      stroke={stroke}
    />
  );
  return (
    <svg className="currency-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Defs p={p} kind={cur} theme={theme} />
      <defs>
        <linearGradient id={`${p}tk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.face[0]} />
          <stop offset="1" stopColor={t.face[1]} />
        </linearGradient>
        <linearGradient id={`${p}gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Backdrop p={p} rays={0} />
      <ellipse cx="200" cy="256" rx="155" ry="18" fill={`url(#${p}sh)`} />
      <g transform="translate(48 80) scale(1.17) rotate(-9 130 58)">
        {kind === "month" && <g transform="translate(18 -16) rotate(7 130 58)" opacity=".55">{ticket(t.edge)}</g>}
        <g transform="translate(0 7)">{ticket("#000")}</g>
        <g transform="translate(0 6)" opacity=".9">{ticket(t.edge)}</g>
        {ticket(`url(#${p}tk)`)}
        {ticket(`url(#${p}gloss)`)}
        <line x1="178" y1="12" x2="178" y2="104" stroke={t.edge} strokeWidth="2.5" strokeDasharray="5 6" strokeLinecap="round" />
        <text x="92" y="70" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize={t.label.length > 5 ? 28 : 34} letterSpacing="2" fill={t.ink}>
          {t.label}
        </text>
        <g transform="translate(193 30) scale(.5)" filter={`url(#${p}drop)`}>
          {ITEM[cur](p)}
        </g>
      </g>
      <path d="M330 72 Q330 82 340 82 Q330 82 330 92 Q330 82 320 82 Q330 82 330 72Z" fill="#fff" opacity=".9" />
    </svg>
  );
}
