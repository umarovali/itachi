import { useId } from "react";
import { unitWord } from "../lib/product-name";

// Плитки Telegram: открытая коробка-подарок со звездой на тёмном фоне.
// Цвет коробки зависит от срока: 3 мес. — зелёная, 6 — голубая, 12 — красная.

const BOX: Record<string, [string, string, string]> = {
  green: ["#a8f05a", "#43b52c", "#22751a"],
  blue: ["#8fdcff", "#3398ea", "#1a5cae"],
  red: ["#ff9a86", "#e5383b", "#9c141c"],
};
const colorOf = (months: number) => (months >= 12 ? "red" : months >= 6 ? "blue" : "green");

const useP = () => "tg" + useId().replace(/[^a-zA-Z0-9]/g, "");

const star = (cx: number, cy: number, r: number, rot = 0) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 + rot - 90) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.48 : r;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");

function Frame({ p, title, sub, children }: { p: string; title: string; sub: string; children: React.ReactNode }) {
  return (
    <svg className="currency-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${p}bg`} cx="50%" cy="38%" r="75%">
          <stop offset="0" stopColor="#2c3644" />
          <stop offset="1" stopColor="#161b23" />
        </radialGradient>
        <radialGradient id={`${p}glow`}>
          <stop offset="0" stopColor="#ffd84a" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffd84a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${p}star`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a0" />
          <stop offset=".45" stopColor="#ffd21f" />
          <stop offset="1" stopColor="#f29a06" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${p}bg)`} />
      <ellipse cx="200" cy="110" rx="130" ry="100" fill={`url(#${p}glow)`} />
      <g className="currency-art__pile">{children}</g>
      <g textAnchor="middle" fontFamily="Manrope, Inter, Arial, sans-serif" fontWeight="800">
        <text x="200" y="254" fontSize="40" fill="#fff">{title}</text>
        <text x="200" y="286" fontSize="26" fontWeight="700" fill="#c9d1dc">{sub}</text>
      </g>
    </svg>
  );
}

/** Telegram Premium на N месяцев */
export function TelegramPremiumArt({ months }: { months: number }) {
  const p = useP();
  const [hi, mid, lo] = BOX[colorOf(months)]!;
  return (
    <Frame p={p} title={`${months} ${unitWord("month", months)}`} sub="Premium">
      <defs>
        <linearGradient id={`${p}l`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${p}r`} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor={hi} /><stop offset="1" stopColor={mid} /></linearGradient>
        <linearGradient id={`${p}rib`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe36a" /><stop offset="1" stopColor="#f0a315" /></linearGradient>
      </defs>
      <ellipse cx="200" cy="208" rx="96" ry="12" fill="#000" opacity=".35" />
      {/* задние клапаны и внутренность */}
      <polygon points="120,118 200,98 190,76 112,94" fill={lo} />
      <polygon points="200,98 280,118 288,94 210,76" fill={mid} />
      <polygon points="120,118 200,98 280,118 200,140" fill="#3a1d05" />
      {[[168, 120], [186, 128], [204, 122], [222, 128], [238, 120], [196, 112], [214, 112]].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="11" ry="6" fill={`url(#${p}star)`} stroke="#b86d04" strokeWidth="1.5" />
      ))}
      {/* звезда */}
      <polygon points={star(200, 72, 50, 8)} fill={`url(#${p}star)`} stroke="#c97a05" strokeWidth="3" strokeLinejoin="round" />
      <polygon points={star(194, 66, 22, 8)} fill="#fff" opacity=".35" />
      {/* стенки */}
      <polygon points="120,118 200,140 200,206 128,180" fill={`url(#${p}l)`} />
      <polygon points="200,140 280,118 272,180 200,206" fill={`url(#${p}r)`} />
      <polygon points="153,127 167,131 170,194 156,189" fill={`url(#${p}rib)`} />
      <polygon points="233,131 247,127 244,189 230,194" fill={`url(#${p}rib)`} />
      {[[140, 158], [184, 176], [222, 168], [258, 146]].map(([x, y]) => (
        <polygon key={x} points={star(x!, y!, 7)} fill="#fff" opacity=".35" />
      ))}
      {/* передние клапаны, откинуты наружу */}
      <polygon points="120,118 200,140 172,154 90,128" fill={hi} stroke={lo} strokeWidth="2" strokeLinejoin="round" />
      <polygon points="200,140 280,118 310,128 228,154" fill={hi} stroke={lo} strokeWidth="2" strokeLinejoin="round" />
      <polyline points="120,118 200,140 280,118" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
    </Frame>
  );
}

/** Telegram Stars */
export function TelegramStarsArt() {
  const p = useP();
  return (
    <Frame p={p} title="Stars" sub="Telegram">
      <ellipse cx="200" cy="206" rx="80" ry="11" fill="#000" opacity=".35" />
      <polygon points={star(200, 118, 84, 0)} fill={`url(#${p}star)`} stroke="#c97a05" strokeWidth="4" strokeLinejoin="round" />
      <polygon points={star(190, 106, 38, 0)} fill="#fff" opacity=".3" />
      {[[110, 70, 12], [298, 84, 9], [292, 174, 7], [104, 168, 6]].map(([x, y, r]) => (
        <polygon key={x} points={star(x!, y!, r!)} fill="#ffe36a" />
      ))}
    </Frame>
  );
}
