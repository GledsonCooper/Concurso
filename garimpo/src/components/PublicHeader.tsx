import Link from "next/link";
import { Logo } from "./Logo";
import type { Viewer } from "@/lib/types";

export function PublicHeader({ viewer, dark = false }: { viewer: Viewer | null; dark?: boolean }) {
  return (
    <header className={`relative z-20 mx-auto flex h-20 max-w-7xl items-center gap-6 px-5 sm:px-8`}>
      <Logo dark={dark} />
      <nav className={`ml-auto hidden items-center gap-6 text-sm font-medium sm:flex ${dark ? "text-white/70" : "text-ink-500"}`}>
        <Link href="/#como-funciona" className={dark ? "hover:text-white" : "hover:text-ink-900"}>Como funciona</Link>
        <Link href="/planos" className={dark ? "hover:text-white" : "hover:text-ink-900"}>Planos</Link>
      </nav>
      {viewer ? (
        <Link href="/imoveis" className={`${dark ? "btn-gold" : "btn-primary"} ml-auto sm:ml-0`}>Abrir o Garimpo</Link>
      ) : (
        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          <Link href="/login" className={`btn ${dark ? "text-white hover:bg-white/10" : "btn-ghost"}`}>Entrar</Link>
          <Link href="/cadastro" className={dark ? "btn-gold" : "btn-primary"}>Criar conta grátis</Link>
        </div>
      )}
    </header>
  );
}
