import Link from "next/link";
import { UFS } from "@/lib/property";
import type { UfSummary } from "@/lib/data";

/** Mapa do Brasil em ladrilhos: cada estado um quadrado na posição aproximada. */
const GRID: Record<string, [number, number]> = {
  RR: [2, 0], AP: [4, 0],
  AM: [1, 1], PA: [3, 1], MA: [4, 1], CE: [5, 1], RN: [6, 1],
  AC: [0, 2], RO: [1, 2], TO: [3, 2], PI: [4, 2], PB: [6, 2], PE: [5, 2],
  MT: [2, 3], GO: [3, 3], BA: [4, 3], AL: [6, 3], SE: [5, 3],
  MS: [2, 4], DF: [3, 4], MG: [4, 4], ES: [5, 4],
  SP: [3, 5], RJ: [4, 5],
  PR: [3, 6], SC: [3, 7], RS: [2, 7],
};

/** Escala sequencial de um só tom (âmbar), clara → escura conforme a quantidade de imóveis. */
const RAMP = ["#fff9eb", "#feefc7", "#fde08a", "#fcc94d", "#fbb424", "#d97706", "#b45309"];

export function BrazilTileMap({ data }: { data: UfSummary[] }) {
  const by = new Map(data.map((d) => [d.uf, d]));
  const max = Math.max(1, ...data.map((d) => d.total));
  const step = (n: number) => (n === 0 ? -1 : Math.min(RAMP.length - 1, Math.floor((Math.log(n + 1) / Math.log(max + 1)) * RAMP.length)));
  return (
    <div>
      <div className="mx-auto grid max-w-xl grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: 8 * 7 }, (_, i) => {
          const col = i % 7, row = Math.floor(i / 7);
          const uf = Object.keys(GRID).find((k) => GRID[k][0] === col && GRID[k][1] === row);
          if (!uf) return <div key={i} />;
          const d = by.get(uf);
          const s = step(d?.total ?? 0);
          const dark = s >= 5;
          return (
            <Link
              key={uf}
              href={`/imoveis?uf=${uf}`}
              title={`${UFS[uf]}: ${d?.total ?? 0} imóveis${d?.avg_discount ? `, desconto médio ${d.avg_discount}%` : ""}`}
              className="group relative flex aspect-square flex-col items-center justify-center rounded-xl border border-black/5 transition hover:z-10 hover:scale-110 hover:shadow-xl"
              style={{ background: s < 0 ? "#f4f6fa" : RAMP[s] }}
            >
              <span className={`text-xs font-bold sm:text-sm ${dark ? "text-white" : "text-ink-900"}`}>{uf}</span>
              <span className={`tabular text-[10px] sm:text-xs ${dark ? "text-white/80" : "text-ink-500"}`}>{d?.total ?? 0}</span>
              {d && d.new_week > 0 && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-white" />}
            </Link>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-center gap-2 text-xs text-ink-500">
        <span>Menos</span>
        {RAMP.map((c) => (
          <span key={c} className="h-3 w-6 rounded" style={{ background: c }} />
        ))}
        <span>Mais imóveis</span>
        <span className="ml-3 flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> novidades na semana
        </span>
      </div>
    </div>
  );
}
