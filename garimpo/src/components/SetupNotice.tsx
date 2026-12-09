import { LogoMark } from "./Logo";

/** Mostrado enquanto o Supabase não estiver configurado: o site não exibe dados fictícios. */
export function SetupNotice() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-lg">
        <LogoMark className="h-12 w-12 text-ink-900" />
        <h1 className="display mt-6 text-3xl font-semibold">Falta conectar o banco de dados</h1>
        <p className="mt-2 text-ink-500">O Garimpo mostra apenas imóveis reais, vindos das coletas automáticas. Para começar:</p>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-ink-700">
          <li>Crie um projeto no Supabase e rode o arquivo <code>supabase/schema.sql</code>.</li>
          <li>Defina <code>NEXT_PUBLIC_SUPABASE_URL</code> e <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (no <code>.env.local</code> ou na Vercel).</li>
          <li>Rode a primeira coleta: <code>npm run scrape</code> ou, no GitHub, Actions → Garimpo · coleta.</li>
        </ol>
        <p className="mt-5 text-sm text-ink-400">O passo a passo completo está no README.</p>
      </div>
    </div>
  );
}
