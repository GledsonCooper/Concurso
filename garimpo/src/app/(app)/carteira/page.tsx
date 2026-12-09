import Link from "next/link";
import { Briefcase } from "lucide-react";
import { getFavorites, requireViewer } from "@/lib/data";
import { money } from "@/lib/format";
import { STAGES } from "@/lib/property";
import { estimatedMarketValue } from "@/lib/score";
import { usableArea } from "@/lib/ingest/enrich";
import type { Stage } from "@/lib/types";
import { PipelineCard } from "./PipelineCard";

export const metadata = { title: "Carteira" };

export default async function PipelinePage() {
  await requireViewer();
  const favs = await getFavorites();
  const active = favs.filter((f) => f.stage !== "descartado");
  const totalPrice = active.reduce((s, f) => s + f.listing.price, 0);
  const totalGain = active.reduce((s, f) => s + Math.max(0, (estimatedMarketValue(usableArea(f.listing), f.listing.market_ppm2, f.listing.appraisal) ?? f.listing.price) - f.listing.price), 0);
  const stages = Object.keys(STAGES) as Stage[];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="display text-3xl font-semibold">Sua carteira</h1>
          <p className="mt-1 text-ink-500">Acompanhe cada imóvel do “gostei” até a escritura.</p>
        </div>
        {active.length > 0 && (
          <div className="flex gap-3">
            <div className="card px-4 py-3">
              <p className="text-xs text-ink-500">Em negociação</p>
              <p className="tabular text-lg font-bold">{money(totalPrice)}</p>
            </div>
            <div className="card px-4 py-3">
              <p className="text-xs text-ink-500">Margem potencial</p>
              <p className="tabular text-lg font-bold text-emerald-700">{money(totalGain)}</p>
            </div>
          </div>
        )}
      </header>

      {favs.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <Briefcase className="h-10 w-10 text-gold-500" />
          <p className="display mt-3 text-2xl font-semibold">Sua carteira está vazia</p>
          <p className="mt-2 max-w-md text-ink-500">Toque no coração de um imóvel para salvar aqui. Depois mova entre as etapas, anote o lance máximo e o que viu na visita.</p>
          <Link href="/imoveis" className="btn-primary mt-6">Garimpar imóveis</Link>
        </div>
      ) : (
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          {stages.map((st) => {
            const items = favs.filter((f) => f.stage === st);
            return (
              <section key={st} className="w-72 shrink-0 snap-start">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <span className={`h-2.5 w-2.5 rounded-full ${STAGES[st].color}`} />
                  {STAGES[st].label}
                  <span className="tabular ml-auto rounded-full bg-ink-100 px-2 text-xs text-ink-500">{items.length}</span>
                </h2>
                <div className="space-y-3 rounded-2xl bg-ink-100/40 p-2" style={{ minHeight: 120 }}>
                  {items.map((f) => (
                    <PipelineCard key={f.listing_id} fav={f} listing={f.listing} />
                  ))}
                  {items.length === 0 && <p className="px-2 py-6 text-center text-xs text-ink-400">Nada aqui ainda</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
