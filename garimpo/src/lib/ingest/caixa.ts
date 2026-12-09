import type { RawListing, SourceAdapter } from "./normalize";
import { detectSaleMode, detectType, parseNumberBR, scrub } from "./normalize";

export const CAIXA_UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB",
  "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
];

const LIST_URL = (uf: string) => `https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_${uf}.csv`;
const SCRUB_WORDS = ["caixa", "cef", "caixa econ[oô]mica federal"];

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Localiza cada coluna pelo nome, para tolerar mudanças de ordem no arquivo. */
function mapColumns(header: string[]) {
  const h = header.map(fold);
  const find = (...keys: string[]) => h.findIndex((c) => keys.some((k) => c.includes(k)));
  return {
    id: find("ndoimovel", "imovel"),
    uf: h.findIndex((c) => c === "uf"),
    city: find("cidade"),
    neighborhood: find("bairro"),
    address: find("endereco"),
    price: find("preco"),
    appraisal: find("avaliacao"),
    discount: find("desconto"),
    financing: find("financ"),
    description: find("descricao"),
    mode: find("modalidade"),
    link: find("link"),
  };
}

/** Extrai área, quartos e vagas da descrição livre. */
export function parseDescription(desc: string) {
  const area = (label: string) => {
    const m = desc.match(new RegExp(`([\\d.,]+)\\s*de\\s*[áa]rea\\s*${label}`, "i"));
    const v = m ? parseNumberBR(m[1].includes(",") ? m[1] : m[1].replace(/\.(?=\d{3}\b)/g, "")) : null;
    return v && v > 0 ? v : null;
  };
  const int = (re: RegExp) => {
    const m = desc.match(re);
    return m ? Number(m[1]) : null;
  };
  return {
    type: detectType(desc.split(",")[0] ?? desc),
    area_total: area("total"),
    area_private: area("privativa"),
    area_land: area("do\\s*terreno"),
    bedrooms: int(/(\d+)\s*qto/i),
    parking: int(/(\d+)\s*vaga/i),
  };
}

export function parseCaixaCsv(text: string, ufHint?: string): RawListing[] {
  const lines = text.split(/\r?\n/);
  const headerIdx = lines.findIndex((l) => /;\s*UF\s*;/i.test(l));
  if (headerIdx < 0) return [];
  const cols = mapColumns(lines[headerIdx].split(";").map((c) => c.trim()));
  const out: RawListing[] = [];

  for (const line of lines.slice(headerIdx + 1)) {
    if (!line.trim()) continue;
    const c = line.split(";").map((v) => v.trim());
    const get = (i: number) => (i >= 0 ? c[i] ?? "" : "");
    const externalId = get(cols.id).replace(/\D/g, "");
    const price = parseNumberBR(get(cols.price));
    if (!externalId || !price) continue;

    const desc = get(cols.description);
    const d = parseDescription(desc);
    const fin = get(cols.financing).toLowerCase();
    const raw: Record<string, string> = {};
    lines[headerIdx].split(";").forEach((h, i) => (raw[h.trim()] = c[i] ?? ""));

    out.push({
      source: "caixa",
      external_id: externalId,
      url: get(cols.link) || null,
      property_type: d.type,
      uf: (get(cols.uf) || ufHint || "").toUpperCase(),
      city: get(cols.city).toUpperCase(),
      neighborhood: get(cols.neighborhood) || null,
      address: scrub(get(cols.address), SCRUB_WORDS),
      price,
      appraisal: parseNumberBR(get(cols.appraisal)),
      area_private: d.area_private,
      area_total: d.area_total,
      area_land: d.area_land,
      bedrooms: d.bedrooms,
      parking: d.parking,
      description: scrub(desc, SCRUB_WORDS),
      sale_mode: detectSaleMode(get(cols.mode)),
      accepts_financing: fin.startsWith("s"),
      accepts_fgts: /fgts/i.test(desc) || /fgts/i.test(fin),
      raw,
    });
  }
  return out;
}

async function fetchWithRetry(url: string, tries = 4): Promise<ArrayBuffer> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36",
          Accept: "text/csv,*/*",
        },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.arrayBuffer();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 2000 * 2 ** i));
    }
  }
  throw last;
}

export const caixaAdapter: SourceAdapter = {
  id: "caixa",
  label: "Caixa — Venda de Imóveis",
  async *fetchAll({ ufs = CAIXA_UFS, log }) {
    for (const uf of ufs) {
      try {
        const buf = await fetchWithRetry(LIST_URL(uf));
        const text = new TextDecoder("latin1").decode(buf);
        const items = parseCaixaCsv(text, uf);
        log(`  ${uf}: ${items.length} imóveis`);
        yield items;
      } catch (e) {
        log(`  ${uf}: falhou (${(e as Error).message})`);
        yield [];
      }
      await new Promise((r) => setTimeout(r, 1500)); // educado com o servidor
    }
  },
};
