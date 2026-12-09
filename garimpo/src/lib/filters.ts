import type { Listing, PropertyType, SaleMode } from "./types";

export type SortKey = "score" | "discount" | "price_asc" | "price_desc" | "ppm2" | "newest";

export interface Filters {
  q?: string;
  uf?: string;
  city?: string;
  type?: PropertyType;
  mode?: SaleMode;
  minPrice?: number;
  maxPrice?: number;
  minDiscount?: number;
  minBedrooms?: number;
  minScore?: number;
  financing?: boolean;
  fgts?: boolean;
  isNew?: boolean;
  dropped?: boolean;
  sort: SortKey;
  page: number;
}

export const SORTS: Record<SortKey, string> = {
  score: "Melhor Score",
  discount: "Maior desconto",
  price_asc: "Menor preço",
  price_desc: "Maior preço",
  ppm2: "Menor R$/m²",
  newest: "Mais recentes",
};

export const PAGE_SIZE = 24;
export const NEW_WINDOW_DAYS = 7;

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function get(p: Params, k: string): string | undefined {
  if (p instanceof URLSearchParams) return p.get(k) ?? undefined;
  const v = p[k];
  return Array.isArray(v) ? v[0] : v;
}
const n = (v?: string) => (v && !Number.isNaN(Number(v)) && v.trim() !== "" ? Number(v) : undefined);
const b = (v?: string) => (v === "1" || v === "true" ? true : undefined);

export function parseFilters(p: Params): Filters {
  const sort = get(p, "sort") as SortKey | undefined;
  return {
    q: get(p, "q")?.trim() || undefined,
    uf: get(p, "uf")?.toUpperCase() || undefined,
    city: get(p, "city")?.trim().toUpperCase() || undefined,
    type: (get(p, "type") as PropertyType) || undefined,
    mode: (get(p, "mode") as SaleMode) || undefined,
    minPrice: n(get(p, "minPrice")),
    maxPrice: n(get(p, "maxPrice")),
    minDiscount: n(get(p, "minDiscount")),
    minBedrooms: n(get(p, "minBedrooms")),
    minScore: n(get(p, "minScore")),
    financing: b(get(p, "financing")),
    fgts: b(get(p, "fgts")),
    isNew: b(get(p, "isNew")),
    dropped: b(get(p, "dropped")),
    sort: sort && sort in SORTS ? sort : "score",
    page: Math.max(1, n(get(p, "page")) ?? 1),
  };
}

/** Converte filtros para query string (omitindo valores padrão). */
export function filtersToRecord(f: Partial<Filters>, opts: { keepPage?: boolean } = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (k === "sort" && v === "score") continue;
    if (k === "page" && (!opts.keepPage || v === 1)) continue;
    out[k] = v === true ? "1" : String(v);
  }
  return out;
}

export function filtersToQuery(f: Partial<Filters>, opts?: { keepPage?: boolean }) {
  return new URLSearchParams(filtersToRecord(f, opts)).toString();
}

export function isNewListing(l: Pick<Listing, "first_seen_at">, now = Date.now()) {
  return now - new Date(l.first_seen_at).getTime() < NEW_WINDOW_DAYS * 86_400_000;
}

export function hasPriceDrop(l: Pick<Listing, "previous_price" | "price">) {
  return l.previous_price != null && l.previous_price > l.price;
}

function norm(s: string | null | undefined) {
  return (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Mesma regra usada pelo modo demo e pelos alertas do coletor. */
export function matchesFilters(l: Listing, f: Partial<Filters>, now = Date.now()): boolean {
  if (f.uf && l.uf !== f.uf) return false;
  if (f.city && norm(l.city) !== norm(f.city)) return false;
  if (f.type && l.property_type !== f.type) return false;
  if (f.mode && l.sale_mode !== f.mode) return false;
  if (f.minPrice != null && l.price < f.minPrice) return false;
  if (f.maxPrice != null && l.price > f.maxPrice) return false;
  if (f.minDiscount != null && (l.discount_pct ?? 0) < f.minDiscount) return false;
  if (f.minBedrooms != null && (l.bedrooms ?? 0) < f.minBedrooms) return false;
  if (f.minScore != null && l.score < f.minScore) return false;
  if (f.financing && !l.accepts_financing) return false;
  if (f.fgts && !l.accepts_fgts) return false;
  if (f.isNew && !isNewListing(l, now)) return false;
  if (f.dropped && !hasPriceDrop(l)) return false;
  if (f.q) {
    const hay = norm(`${l.city} ${l.neighborhood} ${l.address} ${l.description} ${l.code}`);
    if (!norm(f.q).split(/\s+/).every((t) => hay.includes(t))) return false;
  }
  return true;
}

export function compareBy(sort: SortKey) {
  return (a: Listing, b: Listing) => {
    switch (sort) {
      case "discount":
        return (b.discount_pct ?? -1) - (a.discount_pct ?? -1);
      case "price_asc":
        return a.price - b.price;
      case "price_desc":
        return b.price - a.price;
      case "ppm2":
        return (a.price_per_m2 ?? Infinity) - (b.price_per_m2 ?? Infinity);
      case "newest":
        return b.first_seen_at.localeCompare(a.first_seen_at);
      default:
        return b.score - a.score || (b.discount_pct ?? 0) - (a.discount_pct ?? 0);
    }
  };
}

export function describeFilters(f: Partial<Filters>): string {
  const parts: string[] = [];
  if (f.type) parts.push(f.type.charAt(0).toUpperCase() + f.type.slice(1));
  if (f.city) parts.push(f.city.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()));
  if (f.uf) parts.push(f.uf);
  if (f.maxPrice) parts.push(`até R$ ${Math.round(f.maxPrice / 1000)} mil`);
  if (f.minDiscount) parts.push(`${f.minDiscount}%+ desconto`);
  if (f.minBedrooms) parts.push(`${f.minBedrooms}+ quartos`);
  if (f.financing) parts.push("financiável");
  if (f.fgts) parts.push("aceita FGTS");
  if (f.q) parts.push(`“${f.q}”`);
  return parts.join(" · ") || "Todos os imóveis";
}
