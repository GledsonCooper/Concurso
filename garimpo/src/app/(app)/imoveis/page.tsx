import Link from "next/link";
import { ArrowRight, Flame, Lock, Sparkles } from "lucide-react";
import { FilterBar } from "@/components/FilterBar";
import { ListingCard } from "@/components/ListingCard";
import { Pagination } from "@/components/Pagination";
import { PropertyArt } from "@/components/PropertyArt";
import { countNewSince, getFavoriteMap, getPublicStats, requireViewer, searchListings, touchLastSeen, trackEvent } from "@/lib/data";
import { filtersToRecord, PAGE_SIZE, parseFilters } from "@/lib/filters";
import { money, percent, relativeDays, titleCase } from "@/lib/format";
import { FREE_PREVIEW_LIMIT, PAYWALL_ENABLED, SCRAPE_INTERVAL_DAYS } from "@/lib/config";
import { PROPERTY_TYPES } from "@/lib/property";

export const metadata = { title: "Oportunidades" };

export default async function ListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireViewer();
  const f = parseFilters(await searchParams);
  const hasFilters = Object.keys(filtersToRecord({ ...f, sort: "score" })).length > 0;

  const [{ items, total }, favs, stats, newSince, picks] = await Promise.all([
    searchListings(f),
    getFavoriteMap(),
    getPublicStats(),
    countNewSince(viewer.last_seen_at),
    hasFilters || f.page > 1 ? Promise.resolve(null) : searchListings({ sort: "score", page: 1, isNew: true }, { pageSize: 3 }),
  ]);
  if (hasFilters) trackEvent(viewer.id, "search", null, filtersToRecord(f)).catch(() => {});
  touchLastSeen(viewer).catch(() => {});

  const locked = PAYWALL_ENABLED && viewer.plan === "free";
  const first = viewer.name?.split(" ")[0];
  const nextUpdate = stats.last_update ? new Date(new Date(stats.last_update).getTime() + SCRAPE_INTERVAL_DAYS * 86_400_000) : null;

  return (
    <div className="space-y-6">
      {!hasFilters && f.page === 1 && (
        <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-gold-700">{greeting()}{first ? `, ${first}` : ""} 👋</p>
            <h1 className="display mt-1 text-3xl font-semibold sm:text-4xl">
              {stats.active.toLocaleString("pt-BR")} imóveis abaixo do mercado
            </h1>
            <p className="mt-1.5 text-ink-500">
              Desconto médio de <strong className="text-emerald-700">{percent(stats.avg_discount)}</strong>{stats.last_update && <> · atualizado {relativeDays(stats.last_update)}</>}
              {nextUpdate && <> · próxima varredura {nextUpdate.toLocaleDateString("pt-BR", { weekday: "long" })}</>}
            </p>
          </div>
          {newSince > 0 && (
            <Link href="/imoveis?isNew=1&sort=newest" className="group flex items-center gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-white transition hover:bg-ink-800">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-400 text-ink-900">
                <Sparkles className="h-5 w-5" />
              </span>
              <span className="text-sm">
                <strong className="block text-base">{newSince} novidades</strong>
                <span className="text-white/60">desde a sua última visita</span>
              </span>
              <ArrowRight className="h-4 w-4 text-white/50 transition group-hover:translate-x-1" />
            </Link>
          )}
        </section>
      )}

      {picks && picks.items.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink-500">
            <Flame className="h-4 w-4 text-gold-600" /> Achados da semana
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {picks.items.map((l, i) => (
              <Link key={l.id} href={`/imoveis/${l.code}`} className="group relative overflow-hidden rounded-2xl text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="absolute inset-0">
                  <PropertyArt type={l.property_type} seed={l.code} className="transition duration-700 group-hover:scale-110" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/95 via-ink-950/50 to-transparent" />
                <div className="relative flex h-52 flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="chip bg-gold-400 text-ink-900">#{i + 1} · Score {l.score}</span>
                    {l.discount_pct && <span className="chip bg-emerald-500 text-white">−{percent(l.discount_pct)}</span>}
                  </div>
                  <div>
                    <p className="text-sm text-white/70">
                      {PROPERTY_TYPES[l.property_type]} · {titleCase(l.neighborhood)} · {titleCase(l.city)}/{l.uf}
                    </p>
                    <p className="tabular display mt-0.5 text-3xl font-semibold">{money(l.price)}</p>
                    {l.appraisal && <p className="tabular text-sm text-white/60">avaliado em {money(l.appraisal)}</p>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <FilterBar key={JSON.stringify(f)} initial={f} total={total} />

      {stats.active === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <p className="display text-2xl font-semibold">A primeira varredura ainda não terminou</p>
          <p className="mt-2 max-w-md text-ink-500">Os imóveis aparecem aqui assim que a coleta automática terminar. Ela roda a cada {SCRAPE_INTERVAL_DAYS} dias.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <p className="display text-2xl font-semibold">Nenhum imóvel com esses filtros</p>
          <p className="mt-2 max-w-md text-ink-500">Crie um alerta desta busca e avisamos por e-mail quando aparecer algo que encaixe. A cada {SCRAPE_INTERVAL_DAYS} dias chegam imóveis novos.</p>
          <Link href="/imoveis" className="btn-secondary mt-6">Ver todos os imóveis</Link>
        </div>
      ) : (
        <div className="relative">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l, i) => (
              <ListingCard key={l.id} l={l} favorite={favs.get(l.id)} index={i} blurred={locked && (f.page - 1) * PAGE_SIZE + i >= FREE_PREVIEW_LIMIT} />
            ))}
          </div>
          {locked && total > FREE_PREVIEW_LIMIT && (
            <div className="sticky bottom-24 mx-auto mt-6 flex max-w-lg items-center gap-4 rounded-2xl bg-ink-900 p-4 text-white shadow-2xl md:bottom-6">
              <Lock className="h-8 w-8 shrink-0 text-gold-300" />
              <p className="text-sm">Você está vendo {FREE_PREVIEW_LIMIT} de {total} oportunidades.</p>
              <Link href="/planos" className="btn-gold ml-auto shrink-0">Desbloquear</Link>
            </div>
          )}
        </div>
      )}
      <Pagination f={f} total={total} pageSize={PAGE_SIZE} basePath="/imoveis" />
    </div>
  );
}

function greeting() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}
