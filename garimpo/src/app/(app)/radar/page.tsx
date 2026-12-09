import Link from "next/link";
import { Radar as RadarIcon, ArrowRight } from "lucide-react";
import { getSavedSearches, requireViewer, searchListings } from "@/lib/data";
import { parseFilters } from "@/lib/filters";
import { SCRAPE_INTERVAL_DAYS } from "@/lib/config";
import { money, percent } from "@/lib/format";
import { SearchActions } from "./SearchActions";

export const metadata = { title: "Radar" };

const SUGGESTIONS = [
  { name: "Apartamentos até R$ 200 mil, financiáveis", q: "type=apartamento&maxPrice=200000&financing=1" },
  { name: "Imperdíveis (Score 80+) em todo o Brasil", q: "minScore=80" },
  { name: "Casas com 40%+ de desconto", q: "type=casa&minDiscount=40" },
  { name: "Terrenos em SP até R$ 150 mil", q: "type=terreno&uf=SP&maxPrice=150000" },
];

export default async function RadarPage() {
  const viewer = await requireViewer();
  const searches = await getSavedSearches();
  const results = await Promise.all(searches.map((s) => searchListings({ ...parseFilters(new URLSearchParams(s.filters)), page: 1 }, { pageSize: 3 })));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="display text-3xl font-semibold">Radar</h1>
        <p className="mt-1 max-w-2xl text-ink-500">
          Salve buscas e receba no e-mail (<strong className="text-ink-700">{viewer.email}</strong>) os imóveis novos que aparecerem. A varredura roda a cada {SCRAPE_INTERVAL_DAYS} dias: seja o primeiro a ver.
        </p>
      </header>

      {searches.length === 0 && (
        <div className="card p-6">
          <RadarIcon className="h-8 w-8 text-gold-500" />
          <p className="mt-3 font-semibold">Nenhum radar ainda</p>
          <p className="text-sm text-ink-500">Faça uma busca em Oportunidades e toque em “Criar alerta desta busca”, ou comece por uma sugestão:</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {searches.map((s, i) => {
          const r = results[i];
          return (
            <article key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{s.name}</h2>
                  <p className="tabular text-sm text-ink-500">{r.total.toLocaleString("pt-BR")} imóveis hoje</p>
                </div>
                <SearchActions id={s.id} alert={s.alert_email} />
              </div>
              <ul className="mt-4 divide-y divide-ink-50">
                {r.items.map((l) => (
                  <li key={l.id}>
                    <Link href={`/imoveis/${l.code}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-gold-700">
                      <span className="truncate">{l.neighborhood?.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())} · {l.city.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</span>
                      <span className="tabular shrink-0 font-semibold">
                        {money(l.price)} {l.discount_pct ? <span className="text-emerald-700">−{percent(l.discount_pct)}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/imoveis?${new URLSearchParams(s.filters)}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-900 hover:underline">
                Ver todos <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          );
        })}
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ink-500">Ideias de radar</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SUGGESTIONS.map((s) => (
            <Link key={s.q} href={`/imoveis?${s.q}`} className="card group flex items-center justify-between gap-3 p-4 text-sm font-medium transition hover:border-gold-300">
              {s.name}
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-400 transition group-hover:translate-x-1 group-hover:text-gold-600" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
