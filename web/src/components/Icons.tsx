import type { ReactNode } from "react";

const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const wrap = (children: ReactNode) => (p: { size?: number }) => (
  <svg {...base} width={p.size ?? 22} height={p.size ?? 22}>{children}</svg>
);

export const IconFire = wrap(<path d="M12 22c4 0 7-2.8 7-7 0-3.2-1.9-5.8-3.6-7.6-.4 2-1.5 3.3-2.9 3.9.4-3.4-.9-6.6-3.5-9.3.1 3.7-2.1 6.2-3.7 8.2C4.2 11.6 5 13.3 5 15c0 4.2 3 7 7 7z" />);
export const IconBolt = wrap(<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />);
export const IconShield = wrap(<><path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6l-8-3z" /><path d="m9 12 2 2 4-4" /></>);
export const IconHeadset = wrap(<><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><path d="M4 14h3v5H5a1 1 0 0 1-1-1v-4zM20 14h-3v5h2a1 1 0 0 0 1-1v-4z" /><path d="M20 19c0 1.5-2 2.5-5 2.5" /></>);
export const IconGift = wrap(<><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7" /><path d="M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></>);
export const IconSend = wrap(<><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7z" /></>);
export const IconArrow = wrap(<path d="M5 12h14M13 6l6 6-6 6" />);
export const IconHome = wrap(<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9z" />);
export const IconStar = wrap(<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />);
export const IconReceipt = wrap(<><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" /><path d="M9 7h6M9 11h6M9 15h4" /></>);
export const IconGrid = wrap(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);

/** Огранённый фиолетовый кристалл (декор) */
export function Gem({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={`gem ${className}`} style={style} viewBox="0 0 100 90" aria-hidden="true">
      <polygon points="22,0 78,0 64,28 36,28" fill="#e9ddff" />
      <polygon points="22,0 36,28 0,28" fill="#b79dff" />
      <polygon points="78,0 100,28 64,28" fill="#a07cff" />
      <polygon points="0,28 36,28 50,90" fill="#7c4dff" />
      <polygon points="36,28 64,28 50,90" fill="#9566ff" />
      <polygon points="64,28 100,28 50,90" fill="#5b2fd9" />
    </svg>
  );
}

/** Кластер кристаллов со свечением для баннеров */
export function GemCluster() {
  return (
    <div className="gem-cluster" aria-hidden="true">
      <span className="gem-cluster__glow" />
      <Gem className="gem--1" />
      <Gem className="gem--2" />
      <Gem className="gem--3" />
      <Gem className="gem--4" />
    </div>
  );
}

/** Календарь с короной — для ваучеров и подписок */
export function IconVoucher({ size = 40 }: { size?: number }) {
  return (
    <svg className="voucher-icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="vi-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b18cff" />
          <stop offset="1" stopColor="#6a35f0" />
        </linearGradient>
      </defs>
      <rect x="6" y="9" width="36" height="33" rx="8" fill="url(#vi-g)" />
      <rect x="6" y="9" width="36" height="10" rx="5" fill="#ffffff" fillOpacity=".22" />
      <rect x="14" y="4" width="4" height="10" rx="2" fill="#e9ddff" />
      <rect x="30" y="4" width="4" height="10" rx="2" fill="#e9ddff" />
      <path d="M15 35h18l2-11-6 4.5L24 22l-5 6.5L13 24z" fill="#fff" />
    </svg>
  );
}

export function IconCheck({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

// Иконки типов товаров для фильтра каталога
export const IconTypeGem = wrap(<><path d="M6 3h12l4 6-10 12L2 9z" /><path d="M2 9h20M12 21 8 9l4-6 4 6-4 12" /></>);
export const IconTicket = wrap(<><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v12" strokeDasharray="2 2" /></>);
export const IconCoin = wrap(<><ellipse cx="12" cy="7" rx="8" ry="3.5" /><path d="M4 7v5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V7" /><path d="M4 12v5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5v-5" /></>);
export const IconSparkle = wrap(<path d="M12 3c.6 4.5 2.5 6.4 7 7-4.5.6-6.4 2.5-7 7-.6-4.5-2.5-6.4-7-7 4.5-.6 6.4-2.5 7-7zM19 16c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5z" />);
