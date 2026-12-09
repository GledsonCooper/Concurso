import Link from "next/link";
import { BedDouble, Car, Maximize2, TrendingDown, Sparkles } from "lucide-react";
import { hasPriceDrop, isNewListing } from "@/lib/filters";
import { money, number, percent, titleCase } from "@/lib/format";
import { PROPERTY_TYPES, SALE_MODES, scoreLabel } from "@/lib/property";
import { usableArea } from "@/lib/ingest/enrich";
import type { Favorite, Listing } from "@/lib/types";
import { PropertyArt } from "./PropertyArt";
import { ScoreRing } from "./ScoreRing";
import { FavoriteButton } from "./FavoriteButton";

export function ListingCard({ l, favorite, blurred = false, index = 0 }: { l: Listing; favorite?: Favorite; blurred?: boolean; index?: number }) {
  const area = usableArea(l);
  const s = scoreLabel(l.score);
  const isNew = isNewListing(l);
  const dropped = hasPriceDrop(l);
  return (
    <article className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg animate-rise" style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}>
      <Link href={`/imoveis/${l.code}`} className="absolute inset-0 z-10" aria-label={`Ver ${PROPERTY_TYPES[l.property_type]} em ${titleCase(l.city)}`} />
      <div className="relative">
      <div className="relative aspect-[16/9] overflow-hidden">
        <PropertyArt type={l.property_type} seed={l.code} className="transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {l.discount_pct != null && l.discount_pct > 0 && <span className="chip bg-emerald-500 text-white shadow-sm">−{percent(l.discount_pct)}</span>}
          {isNew && (
            <span className="chip bg-gold-400 text-ink-900 shadow-sm">
              <Sparkles className="h-3 w-3" /> Novo
            </span>
          )}
          {dropped && (
            <span className="chip bg-white text-rose-600 shadow-sm">
              <TrendingDown className="h-3 w-3" /> Baixou
            </span>
          )}
        </div>
        <div className="absolute right-3 top-3 z-20">
          <FavoriteButton listingId={l.id} initial={!!favorite} compact />
        </div>
      </div>
        <ScoreRing score={l.score} size={48} light className="absolute -bottom-5 right-3 z-20 drop-shadow" />
      </div>
      <div className={blurred ? "pointer-events-none select-none blur-sm" : ""}>
        <div className="flex flex-1 flex-col p-4 pt-3">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <span>{PROPERTY_TYPES[l.property_type]}</span>
            <span className="text-ink-200">•</span>
            <span>{SALE_MODES[l.sale_mode].label}</span>
          </div>
          <h3 className="mt-1 line-clamp-1 pr-12 font-semibold text-ink-900">
            {titleCase(l.neighborhood) || titleCase(l.city)}
          </h3>
          <p className="text-sm text-ink-500">
            {titleCase(l.city)} · {l.uf}
          </p>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              {l.appraisal && l.appraisal > l.price && <p className="tabular text-xs text-ink-400 line-through">{money(l.appraisal)}</p>}
              <p className="tabular text-xl font-bold tracking-tight text-ink-900">{money(l.price)}</p>
            </div>
            <span className={`chip ${s.tone}`}>{s.label}</span>
          </div>
          <div className="mt-3 flex items-center gap-3 border-t border-ink-50 pt-3 text-xs text-ink-500">
            {area && (
              <span className="flex items-center gap-1">
                <Maximize2 className="h-3.5 w-3.5" /> {number(area)} m²
              </span>
            )}
            {l.bedrooms ? (
              <span className="flex items-center gap-1">
                <BedDouble className="h-3.5 w-3.5" /> {l.bedrooms}
              </span>
            ) : null}
            {l.parking ? (
              <span className="flex items-center gap-1">
                <Car className="h-3.5 w-3.5" /> {l.parking}
              </span>
            ) : null}
            {l.price_per_m2 && <span className="tabular ml-auto">{money(l.price_per_m2)}/m²</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
