import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";
import { signOut } from "@/app/(auth)/actions";
import { IS_DEMO } from "@/lib/config";
import type { Viewer } from "@/lib/types";

export function AppHeader({ viewer }: { viewer: Viewer }) {
  const initials = (viewer.name || viewer.email).split(/[\s@.]/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return (
    <>
      {IS_DEMO && (
        <div className="bg-gold-400 px-4 py-1.5 text-center text-xs font-medium text-ink-900">
          Modo demonstração com imóveis fictícios. Configure o Supabase para usar dados reais (veja o README).
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-ink-100/80 bg-sand/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Logo href="/imoveis" />
          <NavLinks admin={viewer.role === "admin"} />
          <div className="ml-auto flex items-center gap-3">
            <Link href="/planos" className="hidden rounded-full border border-gold-300 bg-gold-50 px-3 py-1 text-xs font-semibold text-gold-700 transition hover:bg-gold-100 sm:block">
              {viewer.plan === "beta" ? "Beta grátis · garanta preço de fundador" : `Plano ${viewer.plan}`}
            </Link>
            <div className="group relative">
              <button className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-ink-900 text-xs font-bold text-gold-300" aria-label="Conta">
                {viewer.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={viewer.avatar_url} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  initials
                )}
              </button>
              <div className="invisible absolute right-0 top-full w-60 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                <div className="card p-2 shadow-xl">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-semibold">{viewer.name ?? "Investidor"}</p>
                    <p className="truncate text-xs text-ink-500">{viewer.email}</p>
                  </div>
                  <form action={signOut}>
                    <button className="btn-ghost w-full justify-start">
                      <LogOut className="h-4 w-4" /> Sair
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <NavLinks admin={viewer.role === "admin"} mobile />
    </>
  );
}
