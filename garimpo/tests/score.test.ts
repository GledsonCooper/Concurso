import { test } from "node:test";
import assert from "node:assert/strict";
import { computeScore, discountPct, median } from "../src/lib/score";

const base = { price: 100000, appraisal: 100000, area: 50, marketPpm2: 2000, accepts_financing: false, accepts_fgts: false, sale_mode: "leilao" as const, priceDropped: false };

test("desconto", () => {
  assert.equal(discountPct(60000, 100000), 40);
  assert.equal(discountPct(1, null), null);
});

test("imóvel sem desconto e na mediana tem score baixo", () => {
  assert.ok(computeScore(base).total < 15);
});

test("grande desconto e abaixo do mercado chega perto de 100", () => {
  const s = computeScore({ ...base, price: 40000, accepts_financing: true, accepts_fgts: true, sale_mode: "venda_direta", priceDropped: true });
  assert.equal(s.total, 100);
});

test("score fica entre 0 e 100", () => {
  const s = computeScore({ ...base, price: 1, appraisal: 1e9 });
  assert.ok(s.total <= 100 && s.total >= 0);
});

test("mediana", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(median([]), null);
});
