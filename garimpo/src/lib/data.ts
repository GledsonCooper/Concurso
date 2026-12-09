import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { IS_DEMO } from "./config";
import { demoDataset } from "./demo-data";
import { compareBy, matchesFilters, NEW_WINDOW_DAYS, PAGE_SIZE, type Filters } from "./filters";
import { createClient } from "./supabase/server";
import type { Favorite, Listing, ListingSource, PricePoint, SavedSearch, ScrapeRun, Stage, Viewer } from "./types";

/* ------------------------------------------------------------------ */
/* Modo demonstração: dados em memória                                  */
/* ------------------------------------------------------------------ */

const demo = {
  viewer: {
    id: "demo-user",
    email: "voce@exemplo.com",
    name: "Investidor Demo",
    avatar_url: null,
    role: "admin",
    plan: "beta",
    last_seen_at: new Date(Date.now() - 4 * 86_400_000).toISOString(),
  } satisfies Viewer,
  favorites: new Map<string, Favorite>(),
  searches: [] as SavedSearch[],
  events: [] as { type: string; listing_id?: string | null; created_at: string }[],
};

function seedDemoFavorites() {
  if (demo.favorites.size) return;
  const top = [...demoDataset().listings].sort(compareBy("score")).slice(0, 9);
  const stages: Stage[] = ["radar", "radar", "analise", "analise", "visita", "proposta", "radar", "arrematado", "descartado"];
  top.forEach((l, i) =>
    demo.favorites.set(l.id, {
      listing_id: l.id,
      stage: stages[i],
      notes: i === 5 ? "Lance máximo combinado com o sócio. Ver débito de condomínio." : null,
      target_bid: i === 5 ? Math.round(l.price * 1.05) : null,
      updated_at: new Date().toISOString(),
    }),
  );
  demo.searches.push({
    id: "s1",
    name: "Aptos em Curitiba até 250 mil",
    filters: { city: "CURITIBA", type: "apartamento", maxPrice: "250000" },
    alert_email: true,
    created_at: new Date().toISOString(),
  });
}

/* ------------------------------------------------------------------ */
/* Sessão                                                               */
/* ------------------------------------------------------------------ */

export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (IS_DEMO) return demo.viewer;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email ?? "",
    name: p?.full_name ?? (user.user_metadata?.full_name as string) ?? null,
    avatar_url: p?.avatar_url ?? (user.user_metadata?.avatar_url as string) ?? null,
    role: p?.role ?? "user",
    plan: p?.plan ?? "beta",
    last_seen_at: p?.last_seen_at ?? null,
  };
});

export async function requireViewer() {
  const v = await getViewer();
  if (!v) redirect("/login");
  return v;
}

export async function requireAdmin() {
  const v = await requireViewer();
  if (v.role !== "admin") redirect("/imoveis");
  return v;
}

/** Atualiza "última visita" no máximo a cada hora (usado para o selo "desde sua última visita"). */
export async function touchLastSeen(v: Viewer) {
  if (IS_DEMO) return;
  if (v.last_seen_at && Date.now() - new Date(v.last_seen_at).getTime() < 3_600_000) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", v.id);
}

/* ------------------------------------------------------------------ */
/* Imóveis                                                              */
/* ------------------------------------------------------------------ */

const LISTING_COLUMNS =
  "id,code,property_type,uf,city,neighborhood,address,price,appraisal,discount_pct,area_private,area_total,area_land,bedrooms,parking,description,sale_mode,accepts_financing,accepts_fgts,price_per_m2,market_ppm2,score,status,featured,first_seen_at,last_seen_at,previous_price,price_changed_at";

function normalizeRow(r: Record<string, unknown>): Listing {
  const num = (k: string) => (r[k] == null ? null : Number(r[k]));
  return { ...(r as unknown as Listing), price: Number(r.price), appraisal: num("appraisal"), discount_pct: num("discount_pct"), area_private: num("area_private"), area_total: num("area_total"), area_land: num("area_land"), price_per_m2: num("price_per_m2"), market_ppm2: num("market_ppm2"), previous_price: num("previous_price") };
}

export async function searchListings(f: Filters, opts: { pageSize?: number; includeHidden?: boolean } = {}): Promise<{ items: Listing[]; total: number }> {
  const size = opts.pageSize ?? PAGE_SIZE;
  const from = (f.page - 1) * size;

  if (IS_DEMO) {
    const all = demoDataset()
      .listings.filter((l) => (l.status === "active" || (opts.includeHidden && l.status === "hidden")) && matchesFilters(l, f))
      .sort(compareBy(f.sort));
    return { items: all.slice(from, from + size), total: all.length };
  }

  const supabase = await createClient();
  let q = supabase.from("listings").select(LISTING_COLUMNS, { count: "exact" });
  q = opts.includeHidden ? q.in("status", ["active", "hidden"]) : q.eq("status", "active");
  if (f.uf) q = q.eq("uf", f.uf);
  if (f.city) q = q.ilike("city", f.city);
  if (f.type) q = q.eq("property_type", f.type);
  if (f.mode) q = q.eq("sale_mode", f.mode);
  if (f.minPrice != null) q = q.gte("price", f.minPrice);
  if (f.maxPrice != null) q = q.lte("price", f.maxPrice);
  if (f.minDiscount != null) q = q.gte("discount_pct", f.minDiscount);
  if (f.minBedrooms != null) q = q.gte("bedrooms", f.minBedrooms);
  if (f.minScore != null) q = q.gte("score", f.minScore);
  if (f.financing) q = q.eq("accepts_financing", true);
  if (f.fgts) q = q.eq("accepts_fgts", true);
  if (f.isNew) q = q.gte("first_seen_at", new Date(Date.now() - NEW_WINDOW_DAYS * 86_400_000).toISOString());
  if (f.dropped) q = q.not("previous_price", "is", null);
  if (f.q) {
    for (const term of f.q.replace(/[,()%]/g, " ").split(/\s+/).filter(Boolean).slice(0, 4)) {
      q = q.or(`city.ilike.%${term}%,neighborhood.ilike.%${term}%,address.ilike.%${term}%,code.ilike.%${term}%`);
    }
  }
  const order: Record<Filters["sort"], [string, boolean]> = {
    score: ["score", false],
    discount: ["discount_pct", false],
    price_asc: ["price", true],
    price_desc: ["price", false],
    ppm2: ["price_per_m2", true],
    newest: ["first_seen_at", false],
  };
  const [col, asc] = order[f.sort];
  q = q.order(col, { ascending: asc, nullsFirst: false }).order("id").range(from, from + size - 1);
  const { data, count, error } = await q;
  if (error) throw error;
  return { items: (data ?? []).map(normalizeRow), total: count ?? 0 };
}

export async function getListing(code: string): Promise<{ listing: Listing; history: PricePoint[] } | null> {
  if (IS_DEMO) {
    const d = demoDataset();
    const listing = d.listings.find((l) => l.code === code);
    return listing ? { listing, history: d.history.get(listing.id) ?? [] } : null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select(LISTING_COLUMNS).eq("code", code).maybeSingle();
  if (!data) return null;
  const { data: hist } = await supabase.from("price_history").select("price,recorded_at").eq("listing_id", data.id).order("recorded_at");
  return { listing: normalizeRow(data), history: (hist ?? []).map((h) => ({ price: Number(h.price), recorded_at: h.recorded_at })) };
}

/** Fonte original: o RLS só devolve linhas para administradores. */
export async function getListingSource(listingId: string): Promise<ListingSource | null> {
  if (IS_DEMO) return demoDataset().sources.get(listingId) ?? null;
  const supabase = await createClient();
  const { data } = await supabase.from("listing_sources").select("listing_id,source,external_id,url").eq("listing_id", listingId).maybeSingle();
  return data;
}

export async function getSimilar(l: Listing, limit = 4): Promise<Listing[]> {
  const f = { uf: l.uf, type: l.property_type, sort: "score" as const, page: 1 };
  const { items } = await searchListings({ ...f, city: l.city }, { pageSize: limit + 1 });
  const out = items.filter((x) => x.id !== l.id);
  if (out.length >= limit) return out.slice(0, limit);
  const { items: more } = await searchListings(f, { pageSize: limit + 6 });
  return [...out, ...more.filter((x) => x.id !== l.id && !out.some((o) => o.id === x.id))].slice(0, limit);
}

export async function countNewSince(iso: string | null): Promise<number> {
  if (!iso) return 0;
  if (IS_DEMO) return demoDataset().listings.filter((l) => l.first_seen_at > iso).length;
  const supabase = await createClient();
  const { count } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "active").gt("first_seen_at", iso);
  return count ?? 0;
}

export interface UfSummary {
  uf: string;
  total: number;
  avg_discount: number | null;
  best_score: number;
  new_week: number;
}

export async function getUfSummary(): Promise<UfSummary[]> {
  if (IS_DEMO) {
    const by = new Map<string, Listing[]>();
    for (const l of demoDataset().listings) by.set(l.uf, [...(by.get(l.uf) ?? []), l]);
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    return [...by].map(([uf, ls]) => ({
      uf,
      total: ls.length,
      avg_discount: Math.round((ls.reduce((s, l) => s + (l.discount_pct ?? 0), 0) / ls.length) * 10) / 10,
      best_score: Math.max(...ls.map((l) => l.score)),
      new_week: ls.filter((l) => l.first_seen_at > weekAgo).length,
    }));
  }
  const supabase = await createClient();
  const { data } = await supabase.rpc("uf_summary");
  return (data ?? []).map((r: Record<string, unknown>) => ({ uf: String(r.uf), total: Number(r.total), avg_discount: r.avg_discount == null ? null : Number(r.avg_discount), best_score: Number(r.best_score), new_week: Number(r.new_week) }));
}

export interface PublicStats {
  active: number;
  avg_discount: number | null;
  top_discount: number | null;
  savings: number;
  cities: number;
  new_week: number;
  last_update: string | null;
}

export async function getPublicStats(): Promise<PublicStats> {
  if (IS_DEMO) {
    const ls = demoDataset().listings;
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    return {
      active: ls.length,
      avg_discount: Math.round((ls.reduce((s, l) => s + (l.discount_pct ?? 0), 0) / ls.length) * 10) / 10,
      top_discount: Math.max(...ls.map((l) => l.discount_pct ?? 0)),
      savings: ls.reduce((s, l) => s + Math.max(0, (l.appraisal ?? l.price) - l.price), 0),
      cities: new Set(ls.map((l) => l.uf + l.city)).size,
      new_week: ls.filter((l) => l.first_seen_at > weekAgo).length,
      last_update: new Date(Date.now() - 86_400_000).toISOString(),
    };
  }
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_stats");
  const d = (data ?? {}) as Record<string, unknown>;
  return {
    active: Number(d.active ?? 0),
    avg_discount: d.avg_discount == null ? null : Number(d.avg_discount),
    top_discount: d.top_discount == null ? null : Number(d.top_discount),
    savings: Number(d.savings ?? 0),
    cities: Number(d.cities ?? 0),
    new_week: Number(d.new_week ?? 0),
    last_update: (d.last_update as string) ?? null,
  };
}

export type Teaser = Pick<Listing, "property_type" | "uf" | "city" | "price" | "appraisal" | "discount_pct" | "score">;

export async function getTeasers(): Promise<Teaser[]> {
  if (IS_DEMO) return [...demoDataset().listings].sort(compareBy("score")).slice(0, 6);
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_teasers");
  return (data ?? []).map((r: Record<string, unknown>) => ({ ...(r as unknown as Teaser), price: Number(r.price), appraisal: r.appraisal == null ? null : Number(r.appraisal), discount_pct: r.discount_pct == null ? null : Number(r.discount_pct) }));
}

/* ------------------------------------------------------------------ */
/* Carteira (favoritos com etapa de negociação)                         */
/* ------------------------------------------------------------------ */

export async function getFavorites(): Promise<(Favorite & { listing: Listing })[]> {
  if (IS_DEMO) {
    seedDemoFavorites();
    const byId = new Map(demoDataset().listings.map((l) => [l.id, l]));
    return [...demo.favorites.values()].map((f) => ({ ...f, listing: byId.get(f.listing_id)! })).filter((f) => f.listing);
  }
  const supabase = await createClient();
  const { data } = await supabase.from("favorites").select(`listing_id,stage,notes,target_bid,updated_at,listing:listings(${LISTING_COLUMNS})`).order("updated_at", { ascending: false });
  return (data ?? [])
    .filter((r) => r.listing)
    .map((r) => ({ ...(r as unknown as Favorite), target_bid: r.target_bid == null ? null : Number(r.target_bid), listing: normalizeRow(r.listing as unknown as Record<string, unknown>) }));
}

export async function getFavoriteMap(): Promise<Map<string, Favorite>> {
  if (IS_DEMO) {
    seedDemoFavorites();
    return new Map(demo.favorites);
  }
  const supabase = await createClient();
  const { data } = await supabase.from("favorites").select("listing_id,stage,notes,target_bid,updated_at");
  return new Map((data ?? []).map((f) => [f.listing_id, f as Favorite]));
}

export async function saveFavorite(userId: string, listingId: string, patch: Partial<Pick<Favorite, "stage" | "notes" | "target_bid">>) {
  if (IS_DEMO) {
    const cur = demo.favorites.get(listingId) ?? { listing_id: listingId, stage: "radar" as Stage, notes: null, target_bid: null, updated_at: "" };
    demo.favorites.set(listingId, { ...cur, ...patch, updated_at: new Date().toISOString() });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("favorites")
    .upsert({ user_id: userId, listing_id: listingId, ...patch, updated_at: new Date().toISOString() }, { onConflict: "user_id,listing_id" });
  if (error) throw error;
}

export async function removeFavorite(userId: string, listingId: string) {
  if (IS_DEMO) {
    demo.favorites.delete(listingId);
    return;
  }
  const supabase = await createClient();
  await supabase.from("favorites").delete().eq("user_id", userId).eq("listing_id", listingId);
}

/* ------------------------------------------------------------------ */
/* Radares (buscas salvas com alerta)                                   */
/* ------------------------------------------------------------------ */

export async function getSavedSearches(): Promise<SavedSearch[]> {
  if (IS_DEMO) {
    seedDemoFavorites();
    return [...demo.searches];
  }
  const supabase = await createClient();
  const { data } = await supabase.from("saved_searches").select("id,name,filters,alert_email,created_at").order("created_at", { ascending: false });
  return (data ?? []) as SavedSearch[];
}

export async function createSavedSearch(userId: string, name: string, filters: Record<string, string>) {
  if (IS_DEMO) {
    demo.searches.unshift({ id: `s${Date.now()}`, name, filters, alert_email: true, created_at: new Date().toISOString() });
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("saved_searches").insert({ user_id: userId, name, filters });
  if (error) throw error;
}

export async function updateSavedSearch(id: string, patch: { alert_email?: boolean }) {
  if (IS_DEMO) {
    const s = demo.searches.find((x) => x.id === id);
    if (s && patch.alert_email !== undefined) s.alert_email = patch.alert_email;
    return;
  }
  const supabase = await createClient();
  await supabase.from("saved_searches").update(patch).eq("id", id);
}

export async function deleteSavedSearch(id: string) {
  if (IS_DEMO) {
    demo.searches = demo.searches.filter((s) => s.id !== id);
    return;
  }
  const supabase = await createClient();
  await supabase.from("saved_searches").delete().eq("id", id);
}

/* ------------------------------------------------------------------ */
/* Métricas de validação                                                */
/* ------------------------------------------------------------------ */

export async function trackEvent(userId: string | null, type: string, listingId?: string | null, meta?: Record<string, unknown>) {
  if (IS_DEMO) {
    demo.events.push({ type, listing_id: listingId, created_at: new Date().toISOString() });
    return;
  }
  if (!userId) return;
  const supabase = await createClient();
  await supabase.from("events").insert({ user_id: userId, type, listing_id: listingId ?? null, meta: meta ?? null });
}

export async function registerInterest(v: Viewer, plan: string) {
  await trackEvent(v.id, "plan_interest", null, { plan });
  if (IS_DEMO) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ interested_plan: plan, interested_at: new Date().toISOString() }).eq("id", v.id);
}

/* ------------------------------------------------------------------ */
/* Administração                                                        */
/* ------------------------------------------------------------------ */

export interface AdminOverview {
  users: number;
  active7d: number;
  signups: { day: string; count: number }[];
  interest: { plan: string; count: number }[];
  listings: { active: number; removed: number; hidden: number };
  runs: ScrapeRun[];
  topViewed: { listing: Listing; views: number }[];
  events7d: { type: string; count: number }[];
}

function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const days = lastDays(30);
  if (IS_DEMO) {
    const ls = demoDataset().listings;
    const r = (i: number) => Math.round(3 + i * 0.9 + Math.abs(Math.sin(i * 1.7)) * 6);
    const now = Date.now();
    return {
      users: 214,
      active7d: 87,
      signups: days.map((day, i) => ({ day, count: r(i) })),
      interest: [
        { plan: "founder", count: 41 },
        { plan: "pro", count: 12 },
      ],
      listings: { active: ls.length, removed: 38, hidden: 2 },
      runs: [0, 3, 6, 9].map((d, i) => ({
        id: `run-${i}`,
        source: "todas",
        status: i === 2 ? "partial" : "success",
        started_at: new Date(now - (d + 1) * 86_400_000).toISOString(),
        finished_at: new Date(now - (d + 1) * 86_400_000 + 14 * 60_000).toISOString(),
        stats: { fetched: 31840 - i * 210, inserted: 412 - i * 30, updated: 1290, removed: 160 + i * 11, price_drops: 57 - i * 4, alerts_sent: 23 },
        error: i === 2 ? "AP: HTTP 503 após 4 tentativas" : null,
      })),
      topViewed: [...ls].sort(compareBy("score")).slice(0, 5).map((listing, i) => ({ listing, views: 96 - i * 13 })),
      events7d: [
        { type: "view_listing", count: 1840 },
        { type: "search", count: 912 },
        { type: "favorite", count: 233 },
        { type: "calculator", count: 175 },
        { type: "plan_interest", count: 53 },
      ],
    };
  }

  const supabase = await createClient();
  const since30 = days[0];
  const since7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [users, profiles30, active7, interest, act, rem, hid, runs, ev] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("created_at").gte("created_at", since30),
    supabase.from("profiles").select("id", { count: "exact", head: true }).gte("last_seen_at", since7),
    supabase.from("profiles").select("interested_plan").not("interested_plan", "is", null),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "removed"),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "hidden"),
    supabase.from("scrape_runs").select("*").order("started_at", { ascending: false }).limit(10),
    supabase.from("events").select("type,listing_id").gte("created_at", since7).limit(20000),
  ]);

  const signupCount = new Map<string, number>();
  for (const p of profiles30.data ?? []) signupCount.set(p.created_at.slice(0, 10), (signupCount.get(p.created_at.slice(0, 10)) ?? 0) + 1);
  const interestCount = new Map<string, number>();
  for (const p of interest.data ?? []) interestCount.set(p.interested_plan, (interestCount.get(p.interested_plan) ?? 0) + 1);
  const typeCount = new Map<string, number>();
  const views = new Map<string, number>();
  for (const e of ev.data ?? []) {
    typeCount.set(e.type, (typeCount.get(e.type) ?? 0) + 1);
    if (e.type === "view_listing" && e.listing_id) views.set(e.listing_id, (views.get(e.listing_id) ?? 0) + 1);
  }
  const topIds = [...views].sort((a, b) => b[1] - a[1]).slice(0, 5);
  let topViewed: AdminOverview["topViewed"] = [];
  if (topIds.length) {
    const { data } = await supabase.from("listings").select(LISTING_COLUMNS).in("id", topIds.map(([id]) => id));
    const byId = new Map((data ?? []).map((r) => [r.id as string, normalizeRow(r)]));
    topViewed = topIds.filter(([id]) => byId.has(id)).map(([id, n]) => ({ listing: byId.get(id)!, views: n }));
  }

  return {
    users: users.count ?? 0,
    active7d: active7.count ?? 0,
    signups: days.map((day) => ({ day, count: signupCount.get(day) ?? 0 })),
    interest: [...interestCount].map(([plan, count]) => ({ plan, count })),
    listings: { active: act.count ?? 0, removed: rem.count ?? 0, hidden: hid.count ?? 0 },
    runs: (runs.data ?? []) as ScrapeRun[],
    topViewed,
    events7d: [...typeCount].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
  };
}

export async function adminListings(f: Filters): Promise<{ items: (Listing & { source: ListingSource | null })[]; total: number }> {
  const { items, total } = await searchListings(f, { pageSize: 50, includeHidden: true });
  if (IS_DEMO) return { items: items.map((l) => ({ ...l, source: demoDataset().sources.get(l.id) ?? null })), total };
  const supabase = await createClient();
  const { data } = await supabase.from("listing_sources").select("listing_id,source,external_id,url").in("listing_id", items.map((l) => l.id));
  const byId = new Map((data ?? []).map((s) => [s.listing_id, s as ListingSource]));
  return { items: items.map((l) => ({ ...l, source: byId.get(l.id) ?? null })), total };
}

export async function setListingFlags(id: string, patch: { status?: "active" | "hidden"; featured?: boolean }) {
  if (IS_DEMO) {
    const l = demoDataset().listings.find((x) => x.id === id);
    if (l) Object.assign(l, patch);
    return;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("listings").update(patch).eq("id", id);
  if (error) throw error;
}
