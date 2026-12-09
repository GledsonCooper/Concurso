import { createHash } from "node:crypto";
import type { PropertyType, SaleMode } from "../types";

/** Imóvel normalizado vindo de qualquer fonte, antes de ir para o banco. */
export interface RawListing {
  source: string;
  external_id: string;
  url: string | null;
  property_type: PropertyType;
  uf: string;
  city: string;
  neighborhood: string | null;
  address: string | null;
  price: number;
  appraisal: number | null;
  area_private: number | null;
  area_total: number | null;
  area_land: number | null;
  bedrooms: number | null;
  parking: number | null;
  description: string | null;
  sale_mode: SaleMode;
  accepts_financing: boolean;
  accepts_fgts: boolean;
  raw: Record<string, string>;
}

/** Interface que toda fonte de imóveis implementa. Para adicionar um portal novo, crie um adaptador. */
export interface SourceAdapter {
  id: string;
  label: string;
  fetchAll(opts: { ufs?: string[]; log: (msg: string) => void }): AsyncGenerator<RawListing[]>;
}

/** Código público: não permite deduzir o identificador da fonte original. */
export function publicCode(source: string, externalId: string) {
  const h = createHash("sha256").update(`${source}:${externalId}`).digest();
  const n = h.readUIntBE(0, 6);
  return `GRM-${n.toString(36).toUpperCase().padStart(8, "0").slice(-8)}`;
}

/** "150.000,00" → 150000 ; "45.50" → 45.5 */
export function parseNumberBR(v: string | undefined | null): number | null {
  if (v == null) return null;
  let s = String(v).trim().replace(/[R$\s%]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function detectType(text: string): PropertyType {
  const t = text.toLowerCase();
  if (/apart|apto|flat|kitnet|cobertura|duplex/.test(t)) return "apartamento";
  if (/casa|sobrado|resid[eê]ncia/.test(t)) return "casa";
  if (/terreno|lote|gleba/.test(t)) return "terreno";
  if (/loja|sala|comercial|galp[aã]o|pr[eé]dio|escrit/.test(t)) return "comercial";
  if (/rural|fazenda|s[ií]tio|ch[aá]cara/.test(t)) return "rural";
  return "outro";
}

export function detectSaleMode(text: string): SaleMode {
  const t = text.toLowerCase();
  if (/leil[aã]o/.test(t)) return "leilao";
  if (/licita/.test(t)) return "licitacao";
  if (/venda direta/.test(t)) return "venda_direta";
  if (/venda online|online/.test(t)) return "venda_online";
  return "outro";
}

/** Remove menções que possam identificar a origem do anúncio. */
export function scrub(text: string | null | undefined, words: string[] = []): string | null {
  if (!text) return null;
  let s = text;
  for (const w of words) s = s.replace(new RegExp(`\\b${w}\\b`, "gi"), "");
  s = s.replace(/https?:\/\/\S+/g, "").replace(/www\.\S+/g, "");
  s = s.replace(/\s{2,}/g, " ").replace(/\s+([,.])/g, "$1").trim();
  return s || null;
}
