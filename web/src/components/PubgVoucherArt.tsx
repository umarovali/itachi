import { useId } from "react";

// Плитка недельного набора PUBG в стиле плашек UC: чёрная глянцевая пластина
// со скошенными углами в толстой золотой рамке, серебристая надпись и горсть UC рядом.

const plate = (inset: number) => {
  // восьмиугольник со скошенными углами, как у плашек UC
  const x0 = inset, y0 = inset, x1 = 300 - inset, y1 = 150 - inset, c = 26 - inset * 0.6;
  return `M${x0 + c} ${y0} H${x1 - c} L${x1} ${y0 + c} V${y1 - c} L${x1 - c} ${y1} H${x0 + c} L${x0} ${y1 - c} V${y0 + c} Z`;
};

interface VoucherTheme {
  bg: [string, string, string];
  glow: string;
  sub: string;
  image: string;
}

const THEMES: Record<string, VoucherTheme> = {
  pubg: { bg: ["#c98a24", "#7a4a0c", "#2a1603"], glow: "#ffd77a", sub: "DEAL PACK", image: "/products/pubg-60.png" },
  "mobile-legends": { bg: ["#6a45e8", "#33178f", "#12063d"], glow: "#9db8ff", sub: "DIAMOND PASS", image: "/products/ml-pass.png" },
};

/** Плитка недельного набора: PUBG и Mobile Legends */
export function PubgVoucherArt({ game = "pubg" }: { game?: string }) {
  const t = THEMES[game] ?? THEMES.pubg!;
  const p = "pv" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className="currency-art" viewBox="0 0 480 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${p}bg`} cx="50%" cy="50%" r="70%">
          <stop offset="0" stopColor={t.bg[0]} />
          <stop offset=".5" stopColor={t.bg[1]} />
          <stop offset="1" stopColor={t.bg[2]} />
        </radialGradient>
        <linearGradient id={`${p}gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset=".25" stopColor="#f2c14a" />
          <stop offset=".5" stopColor="#9a6410" />
          <stop offset=".72" stopColor="#f7d36a" />
          <stop offset="1" stopColor="#8a560a" />
        </linearGradient>
        <linearGradient id={`${p}edge`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b07a16" />
          <stop offset="1" stopColor="#4a2c04" />
        </linearGradient>
        <linearGradient id={`${p}black`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3632" />
          <stop offset=".45" stopColor="#141210" />
          <stop offset="1" stopColor="#050404" />
        </linearGradient>
        <linearGradient id={`${p}gloss`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".46" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${p}silver`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".5" stopColor="#d9d4cc" />
          <stop offset=".55" stopColor="#9c958a" />
          <stop offset="1" stopColor="#e9e4dc" />
        </linearGradient>
        <radialGradient id={`${p}glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={t.glow} stopOpacity=".55" />
          <stop offset="1" stopColor={t.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}sh`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#000" stopOpacity=".6" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={`${p}drop`} x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#000" floodOpacity=".5" />
        </filter>
      </defs>

      <rect width="480" height="266" fill={`url(#${p}bg)`} />
      <ellipse cx="240" cy="120" rx="200" ry="110" fill={`url(#${p}glow)`} />
      <ellipse cx="236" cy="228" rx="190" ry="20" fill={`url(#${p}sh)`} />

      <g transform="translate(58 58) scale(.92) rotate(-8 150 75)" filter={`url(#${p}drop)`}>
        {/* толщина пластины */}
        <path d={plate(0)} transform="translate(0 12)" fill={`url(#${p}edge)`} />
        {/* золотая рамка и чёрная середина */}
        <path d={plate(0)} fill={`url(#${p}gold)`} />
        <path d={plate(11)} fill="#2a1a04" />
        <path d={plate(14)} fill={`url(#${p}black)`} />
        <path d={plate(14)} fill={`url(#${p}gloss)`} />
        <path d={plate(0)} fill="none" stroke="#fff6c8" strokeOpacity=".7" strokeWidth="1.5" />
        <text x="150" y="86" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="50" letterSpacing="1" fill="#000" opacity=".6" transform="translate(0 3)">
          WEEKLY
        </text>
        <text x="150" y="86" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="50" letterSpacing="1" fill={`url(#${p}silver)`}>
          WEEKLY
        </text>
        <text x="150" y="116" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="17" letterSpacing="5" fill={`url(#${p}gold)`}>
          {t.sub}
        </text>
      </g>

      <image href={t.image} x="322" y="132" width="138" height="100" preserveAspectRatio="xMidYMid meet" filter={`url(#${p}drop)`} />
      <path d="M86 46 Q86 58 98 58 Q86 58 86 70 Q86 58 74 58 Q86 58 86 46Z" fill="#fff" opacity=".9" />
      <circle cx="420" cy="48" r="2.5" fill="#fff" opacity=".8" />
      <circle cx="60" cy="210" r="2" fill="#fff" opacity=".6" />
    </svg>
  );
}
