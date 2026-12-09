import Link from "next/link";
import { Logo } from "./Logo";
import { GOOGLE_AUTH, IS_DEMO } from "@/lib/config";
import { signInWithGoogle } from "@/app/(auth)/actions";

export function AuthShell({ title, subtitle, children, footer, next }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode; next?: string }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-900 p-12 text-white lg:flex lg:flex-col">
        <div className="grain absolute inset-0 opacity-60" />
        <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="relative">
          <Logo dark />
        </div>
        <div className="relative mt-auto max-w-md">
          <p className="display text-4xl leading-tight font-medium">
            Imóveis até <span className="text-gold-300">60% abaixo</span> da avaliação, sem abrir dezenas de sites.
          </p>
          <p className="mt-4 text-sm text-white/50">Nós varremos a internet. Você só escolhe a melhor oportunidade.</p>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-sm">
            <div><p className="display text-2xl text-gold-300">3 dias</p><p className="text-white/50">entre atualizações</p></div>
            <div><p className="display text-2xl text-gold-300">27</p><p className="text-white/50">estados cobertos</p></div>
            <div><p className="display text-2xl text-gold-300">0–100</p><p className="text-white/50">Score por imóvel</p></div>
          </div>
        </div>
      </aside>
      <main className="flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="display text-3xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-1.5 text-ink-500">{subtitle}</p>}
          {IS_DEMO && <p className="mt-4 rounded-xl bg-gold-50 px-3 py-2 text-sm text-gold-700">Modo demonstração: qualquer e-mail e senha entram.</p>}
          {(GOOGLE_AUTH || IS_DEMO) && (
            <>
              <form action={signInWithGoogle} className="mt-6">
                <input type="hidden" name="next" value={next ?? ""} />
                <button className="btn-secondary w-full py-3">
                  <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>
                  Continuar com Google
                </button>
              </form>
              <div className="my-6 flex items-center gap-3 text-xs text-ink-400"><span className="h-px flex-1 bg-ink-100" />ou com e-mail<span className="h-px flex-1 bg-ink-100" /></div>
            </>
          )}
          <div className={GOOGLE_AUTH || IS_DEMO ? "" : "mt-6"}>{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-ink-500">{footer}</div>}
          <p className="mt-10 text-center text-xs text-ink-400"><Link href="/" className="hover:text-ink-700">← Voltar ao início</Link></p>
        </div>
      </main>
    </div>
  );
}

export function FormMessage({ state }: { state?: { error?: string; success?: string } }) {
  if (!state) return null;
  if (state.error) return <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>;
  if (state.success) return <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.success}</p>;
  return null;
}
