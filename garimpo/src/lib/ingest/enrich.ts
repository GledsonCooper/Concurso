import { computeScore, discountPct, median } from "../score";
import type { PropertyType } from "../types";
import type { RawListing } from "./normalize";

export function usableArea(l: { property_type: PropertyType; area_private: number | null; area_total: number | null; area_land: number | null }) {
  if (l.property_type === "terreno" || l.property_type === "rural") return l.area_land ?? l.area_total;
  return l.area_private ?? l.area_total ?? null;
}

export interface MarketStat {
  key: string;
  uf: string;
  city: string | null;
  property_type: PropertyType;
  median_ppm2: number;
  sample: number;
}

const MIN_SAMPLE = 5;

/**
 * Mediana de R$/m² por cidade+tipo e por estado+tipo.
 * Usamos a avaliação oficial (não o preço com desconto) para estimar o valor de mercado da região.
 */
export function buildMarketStats(items: Pick<RawListing, "uf" | "city" | "property_type" | "appraisal" | "price" | "area_private" | "area_total" | "area_land">[]) {
  const groups = new Map<string, { uf: string; city: string | null; type: PropertyType; values: number[] }>();
  for (const it of items) {
    const area = usableArea(it);
    const ref = it.appraisal ?? it.price;
    if (!area || area < 10 || !ref) continue;
    const ppm2 = ref / area;
    if (ppm2 < 50 || ppm2 > 60000) continue; // descarta erros de cadastro
    for (const [key, city] of [[`${it.uf}|${it.city}|${it.property_type}`, it.city], [`${it.uf}||${it.property_type}`, null]] as const) {
      const g = groups.get(key) ?? { uf: it.uf, city, type: it.property_type, values: [] };
      g.values.push(ppm2);
      groups.set(key, g);
    }
  }
  const stats = new Map<string, MarketStat>();
  for (const [key, g] of groups) {
    if (g.values.length < MIN_SAMPLE) continue;
    stats.set(key, { key, uf: g.uf, city: g.city, property_type: g.type, median_ppm2: Math.round(median(g.values)!), sample: g.values.length });
  }
  return stats;
}

export function marketPpm2For(stats: Map<string, MarketStat>, l: { uf: string; city: string; property_type: PropertyType }) {
  return stats.get(`${l.uf}|${l.city}|${l.property_type}`)?.median_ppm2 ?? stats.get(`${l.uf}||${l.property_type}`)?.median_ppm2 ?? null;
}

export function enrich(it: RawListing, stats: Map<string, MarketStat>, previousPrice: number | null) {
  const area = usableArea(it);
  const market = marketPpm2For(stats, it);
  const dropped = previousPrice != null && previousPrice > it.price;
  const score = computeScore({
    price: it.price,
    appraisal: it.appraisal,
    area,
    marketPpm2: market,
    accepts_financing: it.accepts_financing,
    accepts_fgts: it.accepts_fgts,
    sale_mode: it.sale_mode,
    priceDropped: dropped,
  });
  return {
    discount_pct: discountPct(it.price, it.appraisal),
    price_per_m2: area ? Math.round(it.price / area) : null,
    market_ppm2: market,
    score: score.total,
  };
}
