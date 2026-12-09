/**
 * Popula o Supabase com ~520 imóveis fictícios para testar o site antes da primeira coleta real.
 * Uso: npm run seed:demo        (remova depois com: npm run seed:demo -- --clean)
 */
import { createAdminClient } from "../src/lib/supabase/admin";
import { generateDemoRaws } from "../src/lib/demo-data";
import type { SourceAdapter } from "../src/lib/ingest/normalize";
import { runSource } from "./lib/pipeline";

async function main() {
  const db = createAdminClient();
  if (process.argv.includes("--clean")) {
    const { data } = await db.from("listing_sources").select("listing_id").eq("source", "demo");
    const ids = (data ?? []).map((d) => d.listing_id);
    for (let i = 0; i < ids.length; i += 500) await db.from("listings").delete().in("id", ids.slice(i, i + 500));
    console.log(`${ids.length} imóveis de demonstração removidos.`);
    return;
  }
  const raws = generateDemoRaws();
  const overrides = new Map(raws.map((r) => [r.external_id, { firstSeen: new Date(r.firstSeen).toISOString(), prev: r.prev }]));
  const adapter: SourceAdapter = {
    id: "demo",
    label: "Dados de demonstração",
    async *fetchAll() {
      yield raws;
    },
  };
  await runSource(db, adapter, { overrides });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
