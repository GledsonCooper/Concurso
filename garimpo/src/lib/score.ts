import type { SaleMode } from "./types";

export interface ScoreInput {
  price: number;
  appraisal: number | null;
  area: number | null;
  /** Mediana do R$/m² do mesmo tipo na cidade (ou no estado, se a cidade tiver poucos imóveis). */
  marketPpm2: number | null;
  accepts_financing: boolean;
  accepts_fgts: boolean;
  sale_mode: SaleMode;
  priceDropped: boolean;
}

export interface ScoreBreakdown {
  discount: number;
  market: number;
  payment: number;
  liquidity: number;
  momentum: number;
  total: number;
}

export const SCORE_WEIGHTS = { discount: 45, market: 30, payment: 12, liquidity: 8, momentum: 5 } as const;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export function discountPct(price: number, appraisal: number | null): number | null {
  if (!appraisal || appraisal <= 0 || price <= 0) return null;
  return Math.round((1 - price / appraisal) * 1000) / 10;
}

/**
 * Score Garimpo (0 a 100): quanto maior, melhor a oportunidade.
 * - Desconto sobre a avaliação oficial (45)
 * - Preço por m² contra a mediana da região (30)
 * - Condições de pagamento: financiamento e FGTS (12)
 * - Modalidade: compra direta fecha mais rápido do que leilão (8)
 * - Momento: o preço acabou de cair (5)
 */
export function computeScore(i: ScoreInput): ScoreBreakdown {
  const d = discountPct(i.price, i.appraisal);
  const discount = d == null ? 10 : clamp(d / 60) * SCORE_WEIGHTS.discount;

  let market = 12; // neutro quando não há área ou referência de mercado
  if (i.area && i.area > 0 && i.marketPpm2 && i.marketPpm2 > 0) {
    const ratio = i.price / i.area / i.marketPpm2;
    // 40% abaixo da mediana ou mais = nota máxima; na mediana ou acima = zero
    market = clamp((1 - ratio) / 0.4) * SCORE_WEIGHTS.market;
  }

  const payment = (i.accepts_financing ? 8 : 0) + (i.accepts_fgts ? 4 : 0);
  const liquidity = { venda_direta: 8, venda_online: 6, licitacao: 4, leilao: 3, outro: 2 }[i.sale_mode];
  const momentum = i.priceDropped ? SCORE_WEIGHTS.momentum : 0;

  const total = Math.round(clamp(discount + market + payment + liquidity + momentum, 0, 100));
  return {
    discount: Math.round(discount),
    market: Math.round(market),
    payment,
    liquidity,
    momentum,
    total,
  };
}

export function median(values: number[]): number | null {
  const v = values.filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** Valor estimado de mercado pela mediana regional; cai para a avaliação oficial se não houver área. */
export function estimatedMarketValue(area: number | null, marketPpm2: number | null, appraisal: number | null) {
  if (area && marketPpm2) return Math.round(area * marketPpm2);
  return appraisal;
}
