import Link from "next/link";
import clsx from "clsx";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={clsx("shrink-0", className)} aria-hidden>
      <rect width="64" height="64" rx="16" fill="currentColor" />
      <path d="M14 44l12-20 8 10 5-6 11 16z" fill="#fbb424" />
      <path d="M26 24l8 10-4 10H14z" fill="#fcc94d" opacity=".55" />
      <circle cx="45" cy="19" r="4.5" fill="#fde08a" />
    </svg>
  );
}

export function Logo({ href = "/", dark = false }: { href?: string; dark?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <LogoMark className={clsx("h-8 w-8", dark ? "text-white/10" : "text-ink-900")} />
      <span className={clsx("display text-xl font-semibold", dark ? "text-white" : "text-ink-900")}>Garimpo</span>
    </Link>
  );
}
