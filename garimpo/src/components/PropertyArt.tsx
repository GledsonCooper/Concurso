import clsx from "clsx";
import type { PropertyType } from "@/lib/types";

/** Ilustração própria por tipo de imóvel: nunca usamos fotos da fonte original (elas revelariam a origem). */
const PALETTES = [
  ["#0b1220", "#263049", "#fbb424"],
  ["#13213b", "#2c4a7a", "#fcc94d"],
  ["#1d2a24", "#2f5546", "#fde08a"],
  ["#2a1d1d", "#5a3a2e", "#fbb424"],
  ["#1c1b2e", "#3d3a6b", "#fcc94d"],
  ["#102a2e", "#1f5c63", "#fde08a"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function PropertyArt({ type, seed, className }: { type: PropertyType; seed: string; className?: string }) {
  const h = hash(seed);
  const [bg, mid, accent] = PALETTES[h % PALETTES.length];
  const sunX = 30 + (h % 140);
  const id = `g${h}`;
  const windows = (x: number, y: number, cols: number, rows: number, w = 7, gap = 5) =>
    Array.from({ length: cols * rows }, (_, i) => {
      const lit = (h >> i % 20) & 1;
      return <rect key={i} x={x + (i % cols) * (w + gap)} y={y + Math.floor(i / cols) * (w + gap + 2)} width={w} height={w + 2} rx="1" fill={lit ? accent : "#ffffff"} opacity={lit ? 0.9 : 0.12} />;
    });

  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" className={clsx("block h-full w-full", className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mid} />
          <stop offset="1" stopColor={bg} />
        </linearGradient>
      </defs>
      <rect width="200" height="120" fill={`url(#${id})`} />
      <circle cx={sunX} cy="30" r="14" fill={accent} opacity=".22" />
      <circle cx={sunX} cy="30" r="7" fill={accent} opacity=".5" />
      <path d={`M0 ${92 + (h % 6)} Q 50 ${80 + (h % 9)} 100 90 T 200 ${86 + (h % 7)} V120 H0Z`} fill="#ffffff" opacity=".05" />
      {type === "apartamento" && (
        <g>
          <rect x="58" y="22" width="48" height="98" fill="#ffffff" opacity=".1" />
          {windows(64, 30, 3, 6)}
          <rect x="112" y="46" width="34" height="74" fill="#ffffff" opacity=".07" />
          {windows(117, 54, 2, 4)}
        </g>
      )}
      {type === "casa" && (
        <g>
          <path d="M60 70 L100 40 L140 70 V110 H60Z" fill="#ffffff" opacity=".1" />
          <path d="M54 72 L100 36 L146 72" stroke={accent} strokeWidth="3" fill="none" strokeLinejoin="round" opacity=".85" />
          <rect x="91" y="84" width="18" height="26" rx="2" fill={accent} opacity=".8" />
          <rect x="70" y="78" width="13" height="12" rx="1.5" fill="#ffffff" opacity=".25" />
          <rect x="117" y="78" width="13" height="12" rx="1.5" fill="#ffffff" opacity=".25" />
        </g>
      )}
      {type === "terreno" && (
        <g>
          <path d="M30 104 L80 72 L170 80 L150 112 Z" fill="#ffffff" opacity=".08" stroke={accent} strokeDasharray="4 4" strokeWidth="1.5" />
          {[[80, 72], [170, 80], [150, 112], [30, 104]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3" fill={accent} />
          ))}
          <path d="M100 70 v-20 l14 6 -14 6" fill={accent} opacity=".9" />
        </g>
      )}
      {type === "comercial" && (
        <g>
          <rect x="55" y="52" width="90" height="58" fill="#ffffff" opacity=".1" />
          <path d="M50 52 h100 l-6 -12 h-88z" fill={accent} opacity=".85" />
          <rect x="64" y="66" width="32" height="44" fill="#ffffff" opacity=".18" />
          <rect x="104" y="66" width="32" height="24" fill="#ffffff" opacity=".18" />
        </g>
      )}
      {(type === "rural" || type === "outro") && (
        <g>
          <path d="M0 96 Q 60 70 120 92 T 200 84 V120 H0Z" fill="#ffffff" opacity=".1" />
          <path d="M120 88 L140 70 L160 88 V104 H120Z" fill={accent} opacity=".8" />
          {[30, 48, 66].map((x) => (
            <g key={x}>
              <rect x={x - 1} y="86" width="2" height="12" fill="#ffffff" opacity=".3" />
              <circle cx={x} cy="82" r="8" fill="#ffffff" opacity=".15" />
            </g>
          ))}
        </g>
      )}
      <rect y="110" width="200" height="10" fill="#000" opacity=".15" />
    </svg>
  );
}
