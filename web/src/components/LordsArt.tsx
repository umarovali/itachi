import { useId, type ReactNode } from "react";

// Плитки Lords Mobile: золотой сундук с синими алмазами на фоне ночного замка.
// Чем больше пакет, тем больше гора алмазов. Пропуска — ларец с картами WEEK / MONTH.

// места алмазов в порядке появления: [x центра, y низа, размер, поворот]
const GEMS: [number, number, number, number][] = [
  [160, 212, 50, -10], [206, 218, 56, 6], [250, 212, 50, 14],
  [122, 208, 46, -18], [288, 208, 46, 20],
  [184, 198, 42, 12], [228, 198, 42, -14],
  [92, 212, 42, 10], [316, 212, 42, -12],
  [138, 184, 40, 16], [272, 184, 40, -18],
  [64, 214, 36, -16], [344, 214, 36, 14],
  [106, 178, 38, -12], [302, 178, 38, 14],
  [78, 188, 34, 18], [330, 188, 34, -16],
  [120, 154, 34, 8], [290, 154, 34, -10],
  [92, 158, 28, -14], [318, 158, 28, 12],
];

const Gem = ({ p, x, y, s, r = 0 }: { p: string; x: number; y: number; s: number; r?: number }) => (
  <use href={`#${p}gem`} transform={`translate(${x} ${y - s / 2}) rotate(${r}) scale(${s / 100}) translate(-50 -50)`} />
);

function Scene({ p, title, sub, children }: { p: string; title: string; sub: string; children: ReactNode }) {
  const lg = (id: string, stops: string[], x2 = 0, y2 = 1) => (
    <linearGradient id={p + id} x1="0" y1="0" x2={x2} y2={y2}>
      {stops.map((c, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}
    </linearGradient>
  );
  const rg = (id: string, color: string, opacity: number) => (
    <radialGradient id={p + id}>
      <stop offset="0" stopColor={color} stopOpacity={opacity} />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient>
  );
  return (
    <svg className="currency-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {lg("sky", ["#7a48e0", "#4a249f", "#1d0b4d"])}
        {lg("gold", ["#fff0a8", "#f7bf3c", "#c57a10"])}
        {lg("gold2", ["#ffd766", "#a75c08"])}
        {lg("red", ["#e0552e", "#8a2110"])}
        {lg("in", ["#3a1206", "#7c2c10"])}
        {lg("box", ["#3d2d66", "#171029"])}
        {lg("card", ["#d48bff", "#8b3df0", "#4a169f"], 1)}
        {lg("card2", ["#f3e6ff", "#b08ae8"], 1)}
        {lg("a", ["#f2fdff", "#8fe3ff"])}
        {lg("b", ["#b5efff", "#39aef5"], 1)}
        {lg("c", ["#58c8ff", "#1668d8"])}
        {lg("d", ["#8fe0ff", "#2a86ea"])}
        {lg("e", ["#2a8cec", "#0b3c9c"])}
        {rg("glow", "#d9b3ff", 0.75)}
        {rg("fire", "#ffb04a", 0.8)}
        {rg("sh", "#0a0220", 0.7)}
        <g id={`${p}gem`}>
          <polygon points="26,12 74,12 64,36 36,36" fill={`url(#${p}a)`} />
          <polygon points="26,12 36,36 4,42" fill={`url(#${p}b)`} />
          <polygon points="74,12 96,42 64,36" fill={`url(#${p}c)`} />
          <polygon points="4,42 36,36 50,94" fill={`url(#${p}c)`} />
          <polygon points="36,36 64,36 50,94" fill={`url(#${p}d)`} />
          <polygon points="64,36 96,42 50,94" fill={`url(#${p}e)`} />
          <polygon points="26,12 74,12 96,42 50,94 4,42" fill="none" stroke="#0a2f86" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="31,16 50,16 40,31" fill="#fff" opacity=".85" />
        </g>
      </defs>

      <rect width="400" height="300" fill={`url(#${p}sky)`} />
      <ellipse cx="200" cy="120" rx="190" ry="130" fill={`url(#${p}glow)`} />
      {/* замок по краям */}
      <path d="M0 300V92h10V80h12v12h12V80h12v12h10v58h14v-10h12v10h14v150z" fill="#2a1066" opacity=".75" />
      <path d="M400 300V72h-10V60h-12v12h-12V60h-12v12h-10v78h-14v-10h-12v10h-14v150z" fill="#2a1066" opacity=".75" />
      <path d="M28 80V34l26 12-26 12M372 60V16l-26 12 26 12" fill="#b04cf0" stroke="#2a1066" strokeWidth="3" />
      {[[28, 124], [372, 108]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="30" fill={`url(#${p}fire)`} />
          <path d={`M${x! - 6} ${y! + 10}v-12a6 7 0 0 1 12 0v12z`} fill="#ffd27a" />
        </g>
      ))}
      <ellipse cx="204" cy="212" rx="180" ry="20" fill={`url(#${p}sh)`} />
      <g className="currency-art__pile">{children}</g>
      {[[96, 52, 8], [306, 40, 6], [262, 22, 4]].map(([x, y, s]) => (
        <path key={x} d={`M${x} ${y! - s!}Q${x} ${y} ${x! + s!} ${y}Q${x} ${y} ${x} ${y! + s!}Q${x} ${y} ${x! - s!} ${y}Q${x} ${y} ${x} ${y! - s!}Z`} fill="#fff" />
      ))}
      <g textAnchor="middle" fill="#fff" stroke="#1d0b4d" strokeLinejoin="round" paintOrder="stroke" fontFamily="Manrope, Arial, sans-serif" fontWeight="800">
        <text x="200" y="258" fontSize="42" strokeWidth="7" letterSpacing="1">{title}</text>
        <text x="200" y="282" fontSize="19" strokeWidth="5" letterSpacing="1">{sub}</text>
      </g>
    </svg>
  );
}

const useP = () => "lm" + useId().replace(/[^a-zA-Z0-9]/g, "");

/** Пакет алмазов: size 0…1 — место пакета среди остальных (0 — самый маленький) */
export function LordsDiamonds({ amount, size }: { amount: string; size: number }) {
  const p = useP();
  const gems = GEMS.slice(0, 5 + Math.round(size * (GEMS.length - 5))).sort((a, b) => a[1] - b[1]);
  const pile = (front: boolean) => gems.filter((g) => g[1] > 190 === front).map(([x, y, s, r]) => <Gem key={`${x}-${y}`} p={p} x={x} y={y} s={s} r={r} />);
  return (
    <Scene p={p} title={amount} sub="Diamonds">
      {pile(false)}
      {/* откинутая крышка */}
      <path d="M138 108V72q0-42 66-42t66 42v36z" fill={`url(#${p}gold2)`} stroke="#5a2a04" strokeWidth="4" strokeLinejoin="round" />
      <path d="M152 108V76q0-32 52-32t52 32v32z" fill={`url(#${p}in)`} />
      <Gem p={p} x={172} y={118} s={42} r={-14} />
      <Gem p={p} x={236} y={118} s={42} r={14} />
      <Gem p={p} x={204} y={118} s={54} />
      {/* корпус */}
      <path d="M132 106h144l-8 88H140z" fill={`url(#${p}red)`} stroke="#5a2a04" strokeWidth="4" strokeLinejoin="round" />
      <path d="M128 102h152v16H128zM134 118h20l5 76h-19zM274 118h-20l-5 76h19z" fill={`url(#${p}gold)`} stroke="#5a2a04" strokeWidth="3" strokeLinejoin="round" />
      <path d="M180 112h48v30q0 18-24 28-24-10-24-28z" fill={`url(#${p}gold)`} stroke="#5a2a04" strokeWidth="3" strokeLinejoin="round" />
      <Gem p={p} x={204} y={156} s={34} />
      <path d="M134 106h92" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      {pile(true)}
    </Scene>
  );
}

/** Недельный или месячный пропуск: ларец с картами */
export function LordsPass({ month }: { month: boolean }) {
  const p = useP();
  const card = (rot: number, fill: string, key: string) => (
    <rect key={key} x="148" y="32" width="108" height="130" rx="10" transform={`rotate(${rot} 202 160)`} fill={`url(#${p}${fill})`} stroke="#2c0b6b" strokeWidth="3" />
  );
  return (
    <Scene p={p} title={month ? "MONTH" : "WEEK"} sub="Diamond Pass">
      {month && card(24, "gold", "g1")}
      {month && card(-24, "gold", "g2")}
      {card(13, "card2", "c1")}
      {card(-13, "card2", "c2")}
      {card(0, "card", "c3")}
      <rect x="156" y="40" width="92" height="114" rx="6" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
      <Gem p={p} x={202} y={128} s={72} />
      {/* ларец */}
      <path d="M112 140h180l-12 66H124z" fill={`url(#${p}box)`} stroke="#120a24" strokeWidth="4" strokeLinejoin="round" />
      <path d="M106 134h192v15H106zM122 194h160l-3 13H125z" fill={`url(#${p}gold)`} stroke="#5a2a04" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="202" cy="171" r="18" fill={`url(#${p}gold)`} stroke="#5a2a04" strokeWidth="3" />
      <Gem p={p} x={202} y={184} s={24} />
      <Gem p={p} x={102} y={212} s={46} r={-14} />
      <Gem p={p} x={302} y={212} s={46} r={14} />
      <Gem p={p} x={136} y={216} s={34} r={10} />
      <Gem p={p} x={270} y={216} s={34} r={-10} />
    </Scene>
  );
}
