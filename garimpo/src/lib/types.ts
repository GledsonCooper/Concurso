export type PropertyType = "apartamento" | "casa" | "terreno" | "comercial" | "rural" | "outro";
export type SaleMode = "venda_direta" | "venda_online" | "leilao" | "licitacao" | "outro";
export type ListingStatus = "active" | "removed" | "hidden";
export type Stage = "radar" | "analise" | "visita" | "proposta" | "arrematado" | "descartado";

/** Imóvel como os assinantes o veem. Nunca contém a fonte original. */
export interface Listing {
  id: string;
  code: string;
  property_type: PropertyType;
  uf: string;
  city: string;
  neighborhood: string | null;
  address: string | null;
  price: number;
  appraisal: number | null;
  discount_pct: number | null;
  area_private: number | null;
  area_total: number | null;
  area_land: number | null;
  bedrooms: number | null;
  parking: number | null;
  description: string | null;
  sale_mode: SaleMode;
  accepts_financing: boolean;
  accepts_fgts: boolean;
  price_per_m2: number | null;
  market_ppm2: number | null;
  score: number;
  status: ListingStatus;
  featured: boolean;
  first_seen_at: string;
  last_seen_at: string;
  previous_price: number | null;
  price_changed_at: string | null;
}

/** Visível só para o administrador. */
export interface ListingSource {
  listing_id: string;
  source: string;
  external_id: string;
  url: string | null;
}

export interface PricePoint {
  price: number;
  recorded_at: string;
}

export interface Favorite {
  listing_id: string;
  stage: Stage;
  notes: string | null;
  target_bid: number | null;
  updated_at: string;
}

export interface SavedSearch {
  id: string;
  name: string;
  filters: Record<string, string>;
  alert_email: boolean;
  created_at: string;
}

export interface ScrapeRun {
  id: string;
  source: string;
  started_at: string;
  finished_at: string | null;
  status: "running" | "success" | "partial" | "error";
  stats: Record<string, number> | null;
  error: string | null;
}

export interface Viewer {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  role: "user" | "admin";
  plan: "beta" | "free" | "pro" | "founder";
  last_seen_at: string | null;
}
