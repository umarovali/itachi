import { useId, type ReactElement } from "react";

export type Country = "kg" | "ru" | "kz" | "uz" | "tj" | "gb";

/** Круглые флаги в SVG (эмодзи-флаги не отображаются на Windows) */
export default function Flag({ country, size = 20 }: { country: Country; size?: number }) {
  const clip = "flag-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg className="flag" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clip}>
          <circle cx="16" cy="16" r="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>{FLAGS[country]}</g>
      <circle cx="16" cy="16" r="15.5" fill="none" stroke="rgba(0,0,0,.12)" />
    </svg>
  );
}

const sunRays = (cx: number, cy: number, r1: number, r2: number, n: number, color: string, w: number) => (
  <g stroke={color} strokeWidth={w} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} />;
    })}
  </g>
);

const FLAGS: Record<Country, ReactElement> = {
  ru: (
    <>
      <rect width="32" height="32" fill="#fff" />
      <rect y="10.67" width="32" height="10.67" fill="#0039a6" />
      <rect y="21.33" width="32" height="10.67" fill="#d52b1e" />
    </>
  ),
  kg: (
    <>
      <rect width="32" height="32" fill="#e8112d" />
      {sunRays(16, 16, 6.2, 10.5, 40, "#ffef00", 1)}
      <circle cx="16" cy="16" r="6.4" fill="#ffef00" />
      <circle cx="16" cy="16" r="4.6" fill="#e8112d" />
      <path d="M12.2 14.2c2.5.7 5.1.7 7.6 0M12.2 17.8c2.5-.7 5.1-.7 7.6 0M14 12.4c-.8 2.4-.8 4.8 0 7.2M18 12.4c.8 2.4.8 4.8 0 7.2" stroke="#ffef00" strokeWidth=".9" fill="none" />
    </>
  ),
  kz: (
    <>
      <rect width="32" height="32" fill="#00afca" />
      {sunRays(16, 13, 5, 8.5, 32, "#fec50c", 1)}
      <circle cx="16" cy="13" r="4.6" fill="#fec50c" />
      <path d="M8 22c3-1.6 5.5-1.2 8 .4 2.5-1.6 5-2 8-.4-2.6.4-4.8 1.4-8 3-3.2-1.6-5.4-2.6-8-3z" fill="#fec50c" />
    </>
  ),
  uz: (
    <>
      <rect width="32" height="32" fill="#fff" />
      <rect width="32" height="10.4" fill="#0099b5" />
      <rect y="21.6" width="32" height="10.4" fill="#1eb53a" />
      <rect y="10.1" width="32" height=".8" fill="#ce1126" />
      <rect y="21.1" width="32" height=".8" fill="#ce1126" />
      <circle cx="8.6" cy="5.4" r="3.2" fill="#fff" />
      <circle cx="9.8" cy="5.4" r="2.8" fill="#0099b5" />
      <g fill="#fff">
        <circle cx="14" cy="3" r=".7" /><circle cx="16.6" cy="3" r=".7" /><circle cx="19.2" cy="3" r=".7" />
        <circle cx="15.3" cy="5.4" r=".7" /><circle cx="17.9" cy="5.4" r=".7" /><circle cx="20.5" cy="5.4" r=".7" />
        <circle cx="16.6" cy="7.8" r=".7" /><circle cx="19.2" cy="7.8" r=".7" />
      </g>
    </>
  ),
  tj: (
    <>
      <rect width="32" height="32" fill="#fff" />
      <rect width="32" height="9.2" fill="#cc0000" />
      <rect y="22.8" width="32" height="9.2" fill="#006600" />
      <path d="M13.2 17.6h5.6l.5-2.4-1.5 1.1-1.8-2.3-1.8 2.3-1.5-1.1z" fill="#f8c300" />
      <g fill="#f8c300">
        <circle cx="10.6" cy="14.6" r=".65" /><circle cx="11.8" cy="12.6" r=".65" /><circle cx="13.8" cy="11.3" r=".65" />
        <circle cx="16" cy="10.9" r=".65" /><circle cx="18.2" cy="11.3" r=".65" /><circle cx="20.2" cy="12.6" r=".65" /><circle cx="21.4" cy="14.6" r=".65" />
      </g>
    </>
  ),
  gb: (
    <g transform="translate(-14 0) scale(1.0667)">
      <rect width="60" height="30" fill="#012169" />
      <path d="M0 0 60 30M60 0 0 30" stroke="#fff" strokeWidth="6" />
      <path d="M0 0 60 30M60 0 0 30" stroke="#c8102e" strokeWidth="2" />
      <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
    </g>
  ),
};
