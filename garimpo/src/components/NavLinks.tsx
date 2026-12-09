"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Gem, Map, Radar, Briefcase, Shield } from "lucide-react";

const LINKS = [
  { href: "/imoveis", label: "Oportunidades", icon: Gem },
  { href: "/mapa", label: "Mapa", icon: Map },
  { href: "/radar", label: "Radar", icon: Radar },
  { href: "/carteira", label: "Carteira", icon: Briefcase },
];

export function NavLinks({ admin, mobile = false }: { admin: boolean; mobile?: boolean }) {
  const path = usePathname();
  const links = admin ? [...LINKS, { href: "/admin", label: "Admin", icon: Shield }] : LINKS;
  if (mobile)
    return (
      <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" style={{ gridTemplateColumns: `repeat(${links.length}, 1fr)` }}>
        {links.map(({ href, label, icon: Icon }) => {
          const on = path === href || path.startsWith(href + "/");
          return (
            <Link key={href} href={href} className={clsx("flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium", on ? "text-ink-900" : "text-ink-400")}>
              <Icon className={clsx("h-5 w-5", on && "text-gold-600")} />
              {label}
            </Link>
          );
        })}
      </nav>
    );
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map(({ href, label, icon: Icon }) => {
        const on = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href} className={clsx("flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition", on ? "bg-ink-900 text-white" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900")}>
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
