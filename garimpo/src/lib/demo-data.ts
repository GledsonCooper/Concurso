import { buildMarketStats, enrich } from "./ingest/enrich";
import type { RawListing } from "./ingest/normalize";
import { publicCode } from "./ingest/normalize";
import type { Listing, ListingSource, PricePoint, PropertyType, SaleMode } from "./types";

/** Gerador determinístico de imóveis fictícios para o modo demonstração. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CITIES: [string, string, number, string[]][] = [
  ["SP", "SÃO PAULO", 9800, ["MOOCA", "TATUAPÉ", "ITAQUERA", "SANTANA", "BUTANTÃ", "VILA MARIANA", "CAPÃO REDONDO", "JABAQUARA"]],
  ["SP", "CAMPINAS", 6200, ["CAMBUÍ", "TAQUARAL", "OURO VERDE", "BARÃO GERALDO"]],
  ["SP", "SOROCABA", 4800, ["CAMPOLIM", "ÉDEN", "WANEL VILLE"]],
  ["RJ", "RIO DE JANEIRO", 8900, ["TIJUCA", "CAMPO GRANDE", "MÉIER", "BARRA DA TIJUCA", "BANGU", "RECREIO"]],
  ["RJ", "NITERÓI", 7500, ["ICARAÍ", "FONSECA", "PIRATININGA"]],
  ["MG", "BELO HORIZONTE", 7000, ["SAVASSI", "PAMPULHA", "VENDA NOVA", "BURITIS", "BARREIRO"]],
  ["MG", "UBERLÂNDIA", 4500, ["SANTA MÔNICA", "TIBERY", "SHOPPING PARK"]],
  ["PR", "CURITIBA", 7800, ["CIDADE INDUSTRIAL", "ÁGUA VERDE", "BOQUEIRÃO", "SÍTIO CERCADO", "PORTÃO", "CAJURU"]],
  ["PR", "LONDRINA", 5200, ["GLEBA PALHANO", "CINCO CONJUNTOS", "JARDIM BANDEIRANTES"]],
  ["PR", "MARINGÁ", 5600, ["ZONA 7", "JARDIM ALVORADA", "NOVO CENTRO"]],
  ["SC", "FLORIANÓPOLIS", 9200, ["INGLESES", "CAMPECHE", "TRINDADE", "CAPOEIRAS"]],
  ["SC", "JOINVILLE", 5300, ["COSTA E SILVA", "AVENTUREIRO", "GLÓRIA"]],
  ["RS", "PORTO ALEGRE", 6400, ["RESTINGA", "PETRÓPOLIS", "SARANDI", "CRISTAL", "PARTENON"]],
  ["RS", "CAXIAS DO SUL", 4600, ["SÃO PELEGRINO", "DESVIO RIZZO"]],
  ["GO", "GOIÂNIA", 5600, ["SETOR BUENO", "JARDIM AMÉRICA", "VILA ROSA", "SETOR MARISTA"]],
  ["DF", "BRASÍLIA", 9000, ["ÁGUAS CLARAS", "SAMAMBAIA", "CEILÂNDIA", "TAGUATINGA", "ASA NORTE"]],
  ["BA", "SALVADOR", 5500, ["PITUBA", "CAJAZEIRAS", "STELLA MARIS", "IMBUÍ", "PERIPERI"]],
  ["PE", "RECIFE", 6100, ["BOA VIAGEM", "VÁRZEA", "IBURA", "CASA AMARELA"]],
  ["CE", "FORTALEZA", 5800, ["MESSEJANA", "ALDEOTA", "PASSARÉ", "MONDUBIM"]],
  ["PA", "BELÉM", 5200, ["MARCO", "PEDREIRA", "ICOARACI"]],
  ["AM", "MANAUS", 4700, ["CIDADE NOVA", "FLORES", "TARUMÃ"]],
  ["ES", "VILA VELHA", 6300, ["PRAIA DA COSTA", "ITAPUÃ", "COBILÂNDIA"]],
  ["MT", "CUIABÁ", 5100, ["JARDIM ITÁLIA", "CPA", "COXIPÓ"]],
  ["MS", "CAMPO GRANDE", 4900, ["TIRADENTES", "MORENINHA", "CENTRO"]],
  ["RN", "NATAL", 5000, ["PONTA NEGRA", "NOVA PARNAMIRIM", "LAGOA NOVA"]],
  ["PB", "JOÃO PESSOA", 5300, ["MANAÍRA", "MANGABEIRA", "BANCÁRIOS"]],
  ["MA", "SÃO LUÍS", 4400, ["TURU", "COHAMA", "CALHAU"]],
  ["AL", "MACEIÓ", 5400, ["PONTA VERDE", "BENEDITO BENTES", "JATIÚCA"]],
  ["SE", "ARACAJU", 4800, ["JARDINS", "SANTA MARIA", "ATALAIA"]],
  ["PI", "TERESINA", 4200, ["FÁTIMA", "DIRCEU", "ININGA"]],
  ["TO", "PALMAS", 4300, ["PLANO DIRETOR SUL", "TAQUARALTO"]],
  ["RO", "PORTO VELHO", 3900, ["NOVA PORTO VELHO", "ELETRONORTE"]],
];

const STREETS = ["RUA DAS ACÁCIAS", "AV. BRASIL", "RUA SÃO JOÃO", "RUA DOS IPÊS", "AV. GETÚLIO VARGAS", "RUA SETE DE SETEMBRO", "RUA PARANÁ", "AV. DAS NAÇÕES", "RUA DAS PALMEIRAS", "RUA TIRADENTES", "RUA DOM PEDRO II", "AV. INDEPENDÊNCIA"];

export interface DemoDataset {
  listings: Listing[];
  sources: Map<string, ListingSource>;
  history: Map<string, PricePoint[]>;
}

let cache: DemoDataset | null = null;
type DemoRaw = RawListing & { firstSeen: number; prev: number | null };

/** Imóveis fictícios no formato de uma fonte, usados também por `npm run seed:demo`. */
export function generateDemoRaws(): DemoRaw[] {
  const r = rng(42);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const now = Date.now();
  const day = 86_400_000;

  const raws: DemoRaw[] = [];
  for (let i = 0; i < 520; i++) {
    const [uf, city, basePpm2, hoods] = CITIES[Math.floor(Math.pow(r(), 1.6) * CITIES.length)];
    const roll = r();
    const type: PropertyType = roll < 0.5 ? "apartamento" : roll < 0.8 ? "casa" : roll < 0.9 ? "terreno" : roll < 0.97 ? "comercial" : "rural";
    const area =
      type === "apartamento" ? 38 + r() * 90 : type === "casa" ? 55 + r() * 170 : type === "terreno" ? 200 + r() * 500 : type === "comercial" ? 30 + r() * 220 : 5000 + r() * 40000;
    const ppm2Factor = type === "terreno" ? 0.22 : type === "rural" ? 0.006 : type === "casa" ? 0.82 : type === "comercial" ? 0.9 : 1;
    const hoodFactor = 0.6 + r() * 0.8;
    const appraisal = Math.round((area * basePpm2 * ppm2Factor * hoodFactor) / 1000) * 1000;
    const disc = Math.min(0.72, Math.max(0, 0.08 + Math.pow(r(), 1.3) * 0.55));
    const price = Math.max(15000, Math.round((appraisal * (1 - disc)) / 500) * 500);
    const modeRoll = r();
    const mode: SaleMode = modeRoll < 0.42 ? "venda_online" : modeRoll < 0.7 ? "venda_direta" : modeRoll < 0.92 ? "leilao" : "licitacao";
    const bedrooms = type === "apartamento" ? 1 + Math.floor(r() * 3) : type === "casa" ? 2 + Math.floor(r() * 3) : null;
    const parking = type === "apartamento" || type === "casa" ? Math.floor(r() * 3) : null;
    const financing = type !== "terreno" && type !== "rural" && r() < 0.62;
    const firstSeen = now - Math.floor(Math.pow(r(), 2) * 90) * day - Math.floor(r() * day);
    const prev = r() < 0.14 ? Math.round((price * (1.06 + r() * 0.18)) / 500) * 500 : null;
    const extId = String(8444400000000 + i * 7919);
    const extras = pick(["WC, Sala, Cozinha", "WC, A.S., Sala, Cozinha", "2 WC, Sala, Cozinha, Varanda", "WC, Sala, Cozinha, Churrasqueira"]);
    const description =
      type === "terreno" || type === "rural"
        ? `${type === "terreno" ? "Terreno" : "Imóvel rural"}, ${area.toFixed(2)} de área do terreno.`
        : `${type === "apartamento" ? "Apartamento" : type === "casa" ? "Casa" : "Sala comercial"}, ${area.toFixed(2)} de área privativa${bedrooms ? `, ${bedrooms} qto(s)` : ""}${parking ? `, ${parking} vaga(s) na garagem` : ""}, ${extras}.`;

    raws.push({
      source: "demo",
      external_id: extId,
      url: `https://exemplo-fonte.com.br/imovel/${extId}`,
      property_type: type,
      uf,
      city,
      neighborhood: pick(hoods),
      address: `${pick(STREETS)}, N. ${10 + Math.floor(r() * 2400)}${type === "apartamento" ? `, APTO ${1 + Math.floor(r() * 18)}0${1 + Math.floor(r() * 4)}` : ""}`,
      price,
      appraisal,
      area_private: type === "terreno" || type === "rural" ? null : Math.round(area * 100) / 100,
      area_total: null,
      area_land: type === "terreno" || type === "rural" ? Math.round(area) : type === "casa" ? Math.round(area * (1.4 + r())) : null,
      bedrooms,
      parking,
      description,
      sale_mode: mode,
      accepts_financing: financing,
      accepts_fgts: financing && r() < 0.8,
      raw: {},
      firstSeen,
      prev,
    });
  }

  return raws;
}

export function demoDataset(): DemoDataset {
  if (cache) return cache;
  const now = Date.now();
  const day = 86_400_000;
  const raws = generateDemoRaws();
  const stats = buildMarketStats(raws);
  const sources = new Map<string, ListingSource>();
  const history = new Map<string, PricePoint[]>();
  const listings: Listing[] = raws.map((it, i) => {
    const e = enrich(it, stats, it.prev);
    const id = `demo-${i}`;
    sources.set(id, { listing_id: id, source: i % 3 === 0 ? "demo-portal-b" : "demo-portal-a", external_id: it.external_id, url: it.url });
    const points: PricePoint[] = [];
    const seen = new Date(it.firstSeen).toISOString();
    if (it.prev) {
      points.push({ price: it.prev, recorded_at: seen });
      points.push({ price: it.price, recorded_at: new Date(it.firstSeen + (now - it.firstSeen) * 0.6).toISOString() });
    } else points.push({ price: it.price, recorded_at: seen });
    history.set(id, points);
    return {
      id,
      code: publicCode(it.source, it.external_id),
      property_type: it.property_type,
      uf: it.uf,
      city: it.city,
      neighborhood: it.neighborhood,
      address: it.address,
      price: it.price,
      appraisal: it.appraisal,
      area_private: it.area_private,
      area_total: it.area_total,
      area_land: it.area_land,
      bedrooms: it.bedrooms,
      parking: it.parking,
      description: it.description,
      sale_mode: it.sale_mode,
      accepts_financing: it.accepts_financing,
      accepts_fgts: it.accepts_fgts,
      status: "active",
      featured: false,
      first_seen_at: seen,
      last_seen_at: new Date(now - day).toISOString(),
      previous_price: it.prev,
      price_changed_at: it.prev ? points[1].recorded_at : null,
      ...e,
    };
  });
  cache = { listings, sources, history };
  return cache;
}
