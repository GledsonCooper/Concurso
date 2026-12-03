"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, GraduationCap, History, LogOut, PlusCircle } from "lucide-react";
import clsx from "clsx";
import { signOut } from "@/app/(auth)/actions";

const LINKS = [
  { href: "/", label: "Painel", icon: BarChart3 },
  { href: "/novo", label: "Novo simulado", icon: PlusCircle },
  { href: "/historico", label: "Histórico", icon: History },
];

export function Nav({ name }: { name: string }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <span className="hidden sm:inline">Simulados Curitiba</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  active(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-40 truncate text-sm text-slate-500 sm:inline">{name}</span>
            <form action={signOut}>
              <button className="btn-ghost px-2.5 py-1.5" title="Sair" aria-label="Sair">
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={clsx(
                "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
                active(l.href) ? "text-brand-600" : "text-slate-500",
              )}
            >
              <l.icon className="h-5 w-5" />
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
