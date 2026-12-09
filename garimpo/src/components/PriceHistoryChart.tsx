"use client";
import { useState } from "react";
import { money, dateBR } from "@/lib/format";
import type { PricePoint } from "@/lib/types";

/** Linha única (preço ao longo do tempo) com crosshair + tooltip. */
export function PriceHistoryChart({ points, appraisal }: { points: PricePoint[]; appraisal: number | null }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = [...points, { price: points.at(-1)!.price, recorded_at: new Date().toISOString() }];
  const W = 560, H = 180, P = { l: 8, r: 8, t: 16, b: 24 };
  const t0 = new Date(data[0].recorded_at).getTime();
  const t1 = Math.max(new Date(data.at(-1)!.recorded_at).getTime(), t0 + 86_400_000);
  const vals = [...data.map((d) => d.price), ...(appraisal ? [appraisal] : [])];
  const lo = Math.min(...vals) * 0.92, hi = Math.max(...vals) * 1.04;
  const x = (iso: string) => P.l + ((new Date(iso).getTime() - t0) / (t1 - t0)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  // degraus: o preço vale até a próxima mudança
  let d = `M${x(data[0].recorded_at)},${y(data[0].price)}`;
  for (let i = 1; i < data.length; i++) d += ` H${x(data[i].recorded_at)} V${y(data[i].price)}`;
  const area = `${d} V${H - P.b} H${x(data[0].recorded_at)} Z`;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Histórico de preço" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="phc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f59e0b" stopOpacity=".18" />
            <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {appraisal && (
          <g>
            <line x1={P.l} x2={W - P.r} y1={y(appraisal)} y2={y(appraisal)} stroke="#cbd3e1" strokeDasharray="4 4" />
            <text x={W - P.r} y={y(appraisal) - 6} textAnchor="end" className="fill-ink-500 text-[11px]">Avaliação {money(appraisal)}</text>
          </g>
        )}
        <line x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} stroke="#e6eaf2" />
        <path d={area} fill="url(#phc)" />
        <path d={d} fill="none" stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(p.recorded_at)} cy={y(p.price)} r={hover === i ? 6 : 4} fill="#d97706" stroke="white" strokeWidth="2" />
            <rect x={x(p.recorded_at) - 18} y={P.t} width="36" height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} />
          </g>
        ))}
        {hover != null && <line x1={x(points[hover].recorded_at)} x2={x(points[hover].recorded_at)} y1={P.t} y2={H - P.b} stroke="#7d8aa3" strokeDasharray="2 3" />}
        <text x={P.l} y={H - 6} className="fill-ink-400 text-[11px]">{dateBR(data[0].recorded_at)}</text>
        <text x={W - P.r} y={H - 6} textAnchor="end" className="fill-ink-400 text-[11px]">hoje</text>
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lg" style={{ left: `${(x(points[hover].recorded_at) / W) * 100}%`, top: `${(y(points[hover].price) / H) * 100}%`, marginTop: -10 }}>
          <div className="tabular font-semibold">{money(points[hover].price)}</div>
          <div className="text-white/60">{dateBR(points[hover].recorded_at)}</div>
        </div>
      )}
    </div>
  );
}
