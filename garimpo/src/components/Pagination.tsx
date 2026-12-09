import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { filtersToRecord, type Filters } from "@/lib/filters";

export function Pagination({ f, total, pageSize, basePath }: { f: Filters; total: number; pageSize: number; basePath: string }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (page: number) => `${basePath}?${new URLSearchParams({ ...filtersToRecord(f), ...(page > 1 ? { page: String(page) } : {}) })}`;
  const around = [...new Set([1, f.page - 1, f.page, f.page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Paginação">
      {f.page > 1 && (
        <Link href={href(f.page - 1)} className="btn-ghost px-2.5" aria-label="Anterior">
          <ChevronLeft className="h-4 w-4" />
        </Link>
      )}
      {around.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - around[i - 1] > 1 && <span className="px-1 text-ink-400">…</span>}
          <Link href={href(p)} className={p === f.page ? "btn bg-ink-900 px-3.5 text-white" : "btn-ghost px-3.5"}>
            {p}
          </Link>
        </span>
      ))}
      {f.page < pages && (
        <Link href={href(f.page + 1)} className="btn-ghost px-2.5" aria-label="Próxima">
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </nav>
  );
}
