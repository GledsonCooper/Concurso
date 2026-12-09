import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, BedDouble, Car, ExternalLink, Landmark, MapPin, Maximize2, ShieldAlert, TrendingDown, Wallet } from "lucide-react";
import { getFavoriteMap, getListing, getListingSource, getSimilar, requireViewer, trackEvent } from "@/lib/data";
import { hasPriceDrop, isNewListing } from "@/lib/filters";
import { dateBR, money, number, percent, relativeDays, titleCase } from "@/lib/format";
import { usableArea } from "@/lib/ingest/enrich";
import { PROPERTY_TYPES, SALE_MODES, scoreLabel } from "@/lib/property";
import { computeScore, estimatedMarketValue, SCORE_WEIGHTS } from "@/lib/score";
import { PropertyArt } from "@/components/PropertyArt";
import { ScoreRing } from "@/components/ScoreRing";
import { FavoriteButton } from "@/components/FavoriteButton";
import { PriceHistoryChart } from "@/components/PriceHistoryChart";
import { InvestmentCalculator } from "@/components/InvestmentCalculator";
import { DueDiligence } from "./DueDiligence";
import { ListingCard } from "@/components/ListingCard";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return { title: code };
}

export default async function ListingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const viewer = await requireViewer();
  const data = await getListing(code);
  if (!data) notFound();
  const { listing: l, history } = data;
  const isAdmin = viewer.role === "admin";
  const [favs, similar, source] = await Promise.all([getFavoriteMap(), getSimilar(l), isAdmin ? getListingSource(l.id) : Promise.resolve(null)]);
  trackEvent(viewer.id, "view_listing", l.id).catch(() => {});

  const area = usableArea(l);
  const breakdown = computeScore({ price: l.price, appraisal: l.appraisal, area, marketPpm2: l.market_ppm2, accepts_financing: l.accepts_financing, accepts_fgts: l.accepts_fgts, sale_mode: l.sale_mode, priceDropped: hasPriceDrop(l) });
  const mv = estimatedMarketValue(area, l.market_ppm2, l.appraisal);
  const gain = mv ? mv - l.price : null;
  const s = scoreLabel(l.score);
  const vsMarket = l.price_per_m2 && l.market_ppm2 ? Math.round((1 - l.price_per_m2 / l.market_ppm2) * 100) : null;
  const title = `${PROPERTY_TYPES[l.property_type]}${l.bedrooms ? ` de ${l.bedrooms} ${l.bedrooms > 1 ? "quartos" : "quarto"}` : ""} em ${titleCase(l.neighborhood) || titleCase(l.city)}`;

  return (
    <div className="space-y-6">
      <Link href="/imoveis" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-4 w-4" /> Todas as oportunidades
      </Link>

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-violet-300 bg-violet-50 px-4 py-3 text-sm text-violet-900">
          <ShieldAlert className="h-5 w-5" />
          <span>
            <strong>Só você vê isto.</strong> Fonte: <code className="rounded bg-white px-1.5 py-0.5">{source?.source ?? "—"}</code> · id original <code className="rounded bg-white px-1.5 py-0.5">{source?.external_id ?? "—"}</code>
          </span>
          {source?.url && (
            <a href={source.url} target="_blank" rel="noreferrer noopener" className="ml-auto inline-flex items-center gap-1.5 font-semibold underline-offset-2 hover:underline">
              Abrir anúncio original <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-sm lg:aspect-auto">
          <PropertyArt type={l.property_type} seed={l.code} />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {isNewListing(l) && <span className="chip bg-gold-400 px-3 py-1 text-sm text-ink-900">✨ Novo no garimpo</span>}
            {hasPriceDrop(l) && (
              <span className="chip bg-white px-3 py-1 text-sm text-rose-600">
                <TrendingDown className="h-4 w-4" /> Baixou {money(l.previous_price! - l.price)}
              </span>
            )}
          </div>
          <span className="absolute bottom-4 left-4 rounded-lg bg-black/40 px-2.5 py-1 font-mono text-xs text-white backdrop-blur">{l.code}</span>
        </div>

        <div className="card p-6">
          <p className="text-sm font-medium text-ink-500">
            {SALE_MODES[l.sale_mode].label} · visto pela primeira vez {relativeDays(l.first_seen_at)}
          </p>
          <h1 className="display mt-1 text-2xl font-semibold leading-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-ink-500">
            <MapPin className="h-4 w-4" /> {titleCase(l.city)} · {l.uf}
          </p>

          <div className="mt-6 flex items-end justify-between gap-4">
            <div>
              {l.appraisal && <p className="tabular text-sm text-ink-400">Avaliado em <span className="line-through">{money(l.appraisal)}</span></p>}
              <p className="tabular display text-4xl font-semibold tracking-tight">{money(l.price)}</p>
              {l.discount_pct != null && l.discount_pct > 0 && (
                <p className="mt-1 text-sm font-semibold text-emerald-700">
                  {percent(l.discount_pct)} abaixo da avaliação · economia de {money((l.appraisal ?? 0) - l.price)}
                </p>
              )}
            </div>
            <div className="text-center">
              <ScoreRing score={l.score} size={76} />
              <span className={`chip mt-1.5 ${s.tone}`}>{s.label}</span>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 rounded-2xl bg-ink-50/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Por que esse Score?</p>
            {(
              [
                ["Desconto sobre a avaliação", breakdown.discount, SCORE_WEIGHTS.discount],
                ["Preço/m² contra a região", breakdown.market, SCORE_WEIGHTS.market],
                ["Financiamento e FGTS", breakdown.payment, SCORE_WEIGHTS.payment],
                ["Facilidade de compra", breakdown.liquidity, SCORE_WEIGHTS.liquidity],
                ["Queda recente de preço", breakdown.momentum, SCORE_WEIGHTS.momentum],
              ] as const
            ).map(([label, v, max]) => (
              <div key={label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
                <span className="text-ink-700">{label}</span>
                <span className="tabular text-xs font-semibold text-ink-500">
                  {v}/{max}
                </span>
                <div className="col-span-2 mt-1 h-1.5 overflow-hidden rounded-full bg-white">
                  <div className="h-full rounded-full bg-gold-500" style={{ width: `${(v / max) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className={`chip px-3 py-1 ${l.accepts_financing ? "bg-emerald-50 text-emerald-700" : "bg-ink-50 text-ink-500"}`}>
              <Landmark className="h-3.5 w-3.5" /> {l.accepts_financing ? "Aceita financiamento" : "Pagamento à vista"}
            </span>
            {l.accepts_fgts && (
              <span className="chip bg-emerald-50 px-3 py-1 text-emerald-700">
                <Wallet className="h-3.5 w-3.5" /> Aceita FGTS
              </span>
            )}
            <span className="chip bg-ink-50 px-3 py-1 text-ink-700" title={SALE_MODES[l.sale_mode].hint}>
              <BadgeCheck className="h-3.5 w-3.5" /> {SALE_MODES[l.sale_mode].label}
            </span>
          </div>
          <div className="mt-5 flex gap-2">
            <FavoriteButton listingId={l.id} initial={favs.has(l.id)} />
            {favs.has(l.id) && <Link href="/carteira" className="btn-ghost">Ver na carteira →</Link>}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Maximize2 className="h-4 w-4" />} label={l.property_type === "terreno" ? "Área do terreno" : "Área privativa"} value={area ? `${number(area)} m²` : "—"} />
        <Stat icon={<BedDouble className="h-4 w-4" />} label="Quartos" value={l.bedrooms ?? "—"} />
        <Stat icon={<Car className="h-4 w-4" />} label="Vagas" value={l.parking ?? "—"} />
        <Stat icon={<Wallet className="h-4 w-4" />} label="Preço por m²" value={l.price_per_m2 ? money(l.price_per_m2) : "—"} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {l.market_ppm2 && l.price_per_m2 && (
            <section className="card p-5">
              <h2 className="font-semibold">Comparado com a região</h2>
              <p className="mt-1 text-sm text-ink-500">
                Mediana de {PROPERTY_TYPES[l.property_type].toLowerCase()}s em {titleCase(l.city)}, calculada pelo Garimpo com base nas avaliações oficiais.
              </p>
              <div className="mt-5 space-y-3">
                <Bar label="Este imóvel" value={l.price_per_m2} max={Math.max(l.price_per_m2, l.market_ppm2)} tone="bg-gold-500" />
                <Bar label="Mediana da região" value={l.market_ppm2} max={Math.max(l.price_per_m2, l.market_ppm2)} tone="bg-ink-200" />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <Mini label="Abaixo da mediana" value={vsMarket != null ? `${vsMarket}%` : "—"} good={(vsMarket ?? 0) > 0} />
                <Mini label="Valor de mercado estimado" value={money(mv)} />
                <Mini label="Margem potencial" value={money(gain)} good={(gain ?? 0) > 0} />
              </div>
            </section>
          )}

          <InvestmentCalculator price={l.price} marketValue={mv} area={area} isAuction={l.sale_mode === "leilao"} propertyType={l.property_type} />

          {history.length > 0 && (
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Histórico de preço</h2>
                <span className="text-xs text-ink-500">desde {dateBR(history[0].recorded_at)}</span>
              </div>
              <div className="mt-3">
                <PriceHistoryChart points={history} appraisal={l.appraisal} />
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold">Detalhes</h2>
            {l.address && (
              <p className="mt-3 flex gap-2 text-sm text-ink-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <span>
                  {titleCase(l.address)}
                  <br />
                  {titleCase(l.neighborhood)} · {titleCase(l.city)}/{l.uf}
                </span>
              </p>
            )}
            {l.description && <p className="mt-3 text-sm leading-relaxed text-ink-500">{l.description}</p>}
            <p className="mt-3 text-xs text-ink-400">{SALE_MODES[l.sale_mode].hint}</p>
            {l.address && (
              <a className="btn-secondary mt-4 w-full" target="_blank" rel="noreferrer noopener" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.address}, ${l.neighborhood ?? ""}, ${l.city} - ${l.uf}`)}`}>
                <MapPin className="h-4 w-4" /> Ver a rua no mapa
              </a>
            )}
          </section>
          <DueDiligence code={l.code} />
        </aside>
      </div>

      {similar.length > 0 && (
        <section>
          <h2 className="display mb-4 text-2xl font-semibold">Parecidos na região</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((x, i) => (
              <ListingCard key={x.id} l={x} favorite={favs.get(x.id)} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
        {icon} {label}
      </p>
      <p className="tabular mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="text-ink-700">{label}</span>
        <span className="tabular font-semibold">{money(value)}/m²</span>
      </div>
      <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-ink-50">
        <div className={`h-full rounded-r-[4px] ${tone}`} style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

function Mini({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="rounded-xl bg-ink-50/60 p-3">
      <p className="text-xs text-ink-500">{label}</p>
      <p className={`tabular mt-0.5 font-semibold ${good ? "text-emerald-700" : ""}`}>{value}</p>
    </div>
  );
}
