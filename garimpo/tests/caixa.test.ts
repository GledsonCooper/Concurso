import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCaixaCsv } from "../src/lib/ingest/caixa";
import { parseNumberBR, publicCode } from "../src/lib/ingest/normalize";

const csv = readFileSync(new URL("./fixtures/caixa-sample.csv", import.meta.url), "utf8");

test("lê todas as linhas válidas", () => {
  const items = parseCaixaCsv(csv);
  assert.equal(items.length, 3);
});

test("normaliza apartamento", () => {
  const [a] = parseCaixaCsv(csv);
  assert.equal(a.external_id, "8444400123456");
  assert.equal(a.property_type, "apartamento");
  assert.equal(a.city, "CURITIBA");
  assert.equal(a.price, 125000);
  assert.equal(a.appraisal, 210000);
  assert.equal(a.area_private, 44.32);
  assert.equal(a.area_total, null);
  assert.equal(a.bedrooms, 2);
  assert.equal(a.parking, 1);
  assert.equal(a.sale_mode, "venda_direta");
  assert.equal(a.accepts_financing, true);
});

test("casa em leilão e terreno em licitação", () => {
  const [, casa, terreno] = parseCaixaCsv(csv);
  assert.equal(casa.property_type, "casa");
  assert.equal(casa.sale_mode, "leilao");
  assert.equal(casa.area_land, 250);
  assert.equal(casa.parking, 2);
  assert.equal(casa.accepts_financing, false);
  assert.equal(terreno.property_type, "terreno");
  assert.equal(terreno.sale_mode, "licitacao");
  assert.equal(terreno.area_land, 360);
});

test("remove menções à fonte original do texto público", () => {
  const items = parseCaixaCsv(csv);
  for (const i of items) {
    assert.doesNotMatch(i.address ?? "", /caixa/i);
    assert.doesNotMatch(i.description ?? "", /caixa|https?:/i);
  }
});

test("código público é estável e não expõe o id original", () => {
  const c = publicCode("caixa", "8444400123456");
  assert.equal(c, publicCode("caixa", "8444400123456"));
  assert.match(c, /^GRM-[0-9A-Z]{8}$/);
  assert.ok(!c.includes("8444400123456"));
});

test("números no formato brasileiro", () => {
  assert.equal(parseNumberBR("1.250.000,50"), 1250000.5);
  assert.equal(parseNumberBR("45.50"), 45.5);
  assert.equal(parseNumberBR("150.000"), 150000);
  assert.equal(parseNumberBR(""), null);
});
