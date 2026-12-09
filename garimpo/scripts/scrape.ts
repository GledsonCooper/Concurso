/**
 * Coletor de imóveis. Roda a cada 3 dias pelo GitHub Actions (.github/workflows/garimpo-scrape.yml)
 * ou manualmente: `npm run scrape` (precisa de NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY).
 *
 * Opções por variável de ambiente:
 *   SCRAPE_UFS=PR,SC   coleta só esses estados
 *   DRY_RUN=1          coleta e calcula, mas não grava
 */
import { createAdminClient } from "../src/lib/supabase/admin";
import { caixaAdapter } from "../src/lib/ingest/caixa";
import type { SourceAdapter } from "../src/lib/ingest/normalize";
import { runSource } from "./lib/pipeline";

// Para adicionar um novo portal, crie um adaptador em src/lib/ingest/ e inclua aqui.
const ADAPTERS: SourceAdapter[] = [caixaAdapter];

async function main() {
  const db = createAdminClient();
  const ufs = process.env.SCRAPE_UFS?.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  let failed = 0;
  for (const adapter of ADAPTERS) {
    try {
      await runSource(db, adapter, { ufs, dryRun: process.env.DRY_RUN === "1" });
    } catch (e) {
      failed++;
      console.error(`Fonte ${adapter.id} falhou:`, (e as Error).message);
    }
  }
  process.exit(failed === ADAPTERS.length ? 1 : 0);
}

main();
