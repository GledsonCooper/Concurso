import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildMarketStats, enrich } from "../../src/lib/ingest/enrich";
import { publicCode, type RawListing, type SourceAdapter } from "../../src/lib/ingest/normalize";
import { matchesFilters, parseFilters, describeFilters } from "../../src/lib/filters";
import type { Listing } from "../../src/lib/types";
import { sendAlertEmail } from "./email";

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const log = (m: string) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

interface Existing {
  listing_id: string;
  external_id: string;
  price: number;
  status: string;
  first_seen_at: string;
  uf: string;
}

async function loadExisting(db: SupabaseClient, source: string) {
  const out = new Map<string, Existing>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("listing_sources")
      .select("listing_id,external_id,listings!inner(price,status,first_seen_at,uf)")
      .eq("source", source)
      .range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) {
      const l = r.listings as unknown as { price: number; status: string; first_seen_at: string; uf: string };
      out.set(r.external_id, { listing_id: r.listing_id, external_id: r.external_id, price: Number(l.price), status: l.status, first_seen_at: l.first_seen_at, uf: l.uf });
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

export interface RunOptions {
  ufs?: string[];
  /** Data de "primeira vez visto" e preço anterior simulados (usado apenas pelo seed de demonstração). */
  overrides?: Map<string, { firstSeen?: string; prev?: number | null }>;
  dryRun?: boolean;
}

export async function runSource(db: SupabaseClient, adapter: SourceAdapter, opts: RunOptions = {}) {
  const { data: run } = await db.from("scrape_runs").insert({ source: adapter.id }).select("id").single();
  const stats = { fetched: 0, inserted: 0, updated: 0, removed: 0, price_drops: 0, alerts_sent: 0, failed_ufs: 0 };
  const now = new Date().toISOString();

  try {
    log(`Coletando ${adapter.label}...`);
    const items: RawListing[] = [];
    const okUfs = new Set<string>();
    const requested = opts.ufs;
    for await (const batch of adapter.fetchAll({ ufs: requested, log })) {
      if (batch.length) batch.forEach((i) => okUfs.add(i.uf));
      else stats.failed_ufs++;
      items.push(...batch);
    }
    // remove duplicados do mesmo arquivo
    const byId = new Map(items.map((i) => [i.external_id, i]));
    const unique = [...byId.values()];
    stats.fetched = unique.length;
    log(`${unique.length} imóveis coletados`);
    if (!unique.length) throw new Error("Nenhum imóvel coletado: fonte fora do ar ou formato mudou");

    const market = buildMarketStats(unique);
    const existing = await loadExisting(db, adapter.id);
    log(`${existing.size} imóveis já conhecidos desta fonte`);

    const listingRows: Record<string, unknown>[] = [];
    const sourceRows: Record<string, unknown>[] = [];
    const historyRows: Record<string, unknown>[] = [];
    const newIds: string[] = [];

    for (const it of unique) {
      const ex = existing.get(it.external_id);
      const ov = opts.overrides?.get(it.external_id);
      const id = ex?.listing_id ?? randomUUID();
      const prevPrice = ex && ex.price !== it.price ? ex.price : (ov?.prev ?? null);
      const e = enrich(it, market, prevPrice);
      const row: Record<string, unknown> = {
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
        ...e,
        status: ex?.status === "hidden" ? "hidden" : "active",
        first_seen_at: ex?.first_seen_at ?? ov?.firstSeen ?? now,
        last_seen_at: now,
        updated_at: now,
      };
      if (prevPrice != null) {
        row.previous_price = prevPrice;
        row.price_changed_at = now;
        if (prevPrice > it.price) stats.price_drops++;
      }
      listingRows.push(row);
      sourceRows.push({ listing_id: id, source: it.source, external_id: it.external_id, url: it.url, raw: it.raw });
      if (!ex) {
        stats.inserted++;
        newIds.push(id);
        if (ov?.prev) historyRows.push({ listing_id: id, price: ov.prev, appraisal: it.appraisal, recorded_at: ov.firstSeen ?? now });
        historyRows.push({ listing_id: id, price: it.price, appraisal: it.appraisal, recorded_at: ov?.prev ? now : (ov?.firstSeen ?? now) });
      } else {
        stats.updated++;
        if (ex.price !== it.price) historyRows.push({ listing_id: id, price: it.price, appraisal: it.appraisal });
      }
    }

    if (opts.dryRun) {
      log(`(simulação) ${JSON.stringify(stats)}`);
      return stats;
    }

    // linhas com e sem previous_price têm colunas diferentes: grava em grupos separados
    const withPrev = listingRows.filter((r) => "previous_price" in r);
    const withoutPrev = listingRows.filter((r) => !("previous_price" in r));
    for (const group of [withPrev, withoutPrev])
      for (const c of chunk(group, 500)) {
        const { error } = await db.from("listings").upsert(c, { onConflict: "id" });
        if (error) throw error;
      }
    for (const c of chunk(sourceRows, 500)) {
      const { error } = await db.from("listing_sources").upsert(c, { onConflict: "listing_id" });
      if (error) throw error;
    }
    for (const c of chunk(historyRows, 1000)) {
      const { error } = await db.from("price_history").insert(c);
      if (error) throw error;
    }
    log(`Gravados: ${stats.inserted} novos, ${stats.updated} atualizados, ${stats.price_drops} quedas de preço`);

    // Imóveis que sumiram da fonte → "removed". Só nos estados que responderam,
    // e só se a coleta não encolheu de forma suspeita (proteção contra falhas da fonte).
    const seen = new Set(unique.map((i) => i.external_id));
    const knownActiveInOkUfs = [...existing.values()].filter((e) => e.status === "active" && okUfs.has(e.uf));
    const gone = knownActiveInOkUfs.filter((e) => !seen.has(e.external_id));
    if (knownActiveInOkUfs.length && gone.length / knownActiveInOkUfs.length > 0.5) {
      log(`ATENÇÃO: ${gone.length} imóveis sumiram (mais da metade). Remoção ignorada por segurança.`);
    } else {
      for (const c of chunk(gone.map((g) => g.listing_id), 500)) {
        await db.from("listings").update({ status: "removed", updated_at: now }).in("id", c);
      }
      stats.removed = gone.length;
      log(`${gone.length} imóveis saíram do ar`);
    }

    // Referência de mercado
    const marketRows = [...market.values()].map((m) => ({ ...m, updated_at: now }));
    for (const c of chunk(marketRows, 500)) await db.from("market_stats").upsert(c, { onConflict: "key" });

    stats.alerts_sent = await sendAlerts(db, newIds);

    await db
      .from("scrape_runs")
      .update({ status: stats.failed_ufs ? "partial" : "success", stats, finished_at: new Date().toISOString() })
      .eq("id", run!.id);
    log(`Concluído: ${JSON.stringify(stats)}`);
    return stats;
  } catch (e) {
    await db
      .from("scrape_runs")
      .update({ status: "error", stats, error: (e as Error).message, finished_at: new Date().toISOString() })
      .eq("id", run!.id);
    throw e;
  }
}

/** Envia um e-mail por radar com os imóveis novos que batem com os filtros salvos. */
async function sendAlerts(db: SupabaseClient, newIds: string[]) {
  if (!newIds.length) return 0;
  const { data: searches } = await db.from("saved_searches").select("id,user_id,name,filters").eq("alert_email", true);
  if (!searches?.length) return 0;

  const fresh: Listing[] = [];
  for (const c of chunk(newIds, 300)) {
    const { data } = await db.from("listings").select("*").in("id", c).eq("status", "active");
    fresh.push(...((data ?? []) as Listing[]).map((l) => ({ ...l, price: Number(l.price), discount_pct: l.discount_pct == null ? null : Number(l.discount_pct) })));
  }

  const { data: profiles } = await db.from("profiles").select("id,email,full_name").in("id", [...new Set(searches.map((s) => s.user_id))]);
  const byUser = new Map((profiles ?? []).map((p) => [p.id, p]));
  let sent = 0;
  for (const s of searches) {
    const f = parseFilters(new URLSearchParams(s.filters as Record<string, string>));
    const matches = fresh.filter((l) => matchesFilters(l, { ...f, isNew: undefined })).sort((a, b) => b.score - a.score);
    const p = byUser.get(s.user_id);
    if (!matches.length || !p?.email) continue;
    const ok = await sendAlertEmail({ to: p.email, name: p.full_name, searchName: s.name || describeFilters(f), listings: matches.slice(0, 10), total: matches.length });
    if (ok) {
      sent++;
      await db.from("saved_searches").update({ last_notified_at: new Date().toISOString() }).eq("id", s.id);
    }
  }
  log(`${sent} alertas enviados`);
  return sent;
}
