import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { adminListings, requireAdmin } from "@/lib/data";
import { parseFilters } from "@/lib/filters";
import { money, percent, relativeDays, titleCase } from "@/lib/format";
import { PROPERTY_TYPES } from "@/lib/property";
import { Pagination } from "@/components/Pagination";
import { Flags } from "./Flags";

export const metadata = { title: "Admin · Imóveis" };

export default async function AdminListingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const f = parseFilters(await searchParams);
  const { items, total } = await adminListings(f);
  return (
    <div className="space-y-5">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-4 w-4" /> Painel
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-3xl font-semibold">Imóveis e fontes</h1>
          <p className="text-ink-500">Só administradores veem de onde cada imóvel veio. {total.toLocaleString("pt-BR")} imóveis.</p>
        </div>
        <form className="flex gap-2">
          <input name="q" defaultValue={f.q} placeholder="Código, cidade, bairro…" className="input w-64" />
          <button className="btn-primary">Buscar</button>
        </form>
      </header>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-ink-50/60 text-left text-xs text-ink-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Código</th>
              <th className="px-2 py-2.5 font-medium">Imóvel</th>
              <th className="px-2 py-2.5 text-right font-medium">Preço</th>
              <th className="px-2 py-2.5 text-right font-medium">Desc.</th>
              <th className="px-2 py-2.5 text-right font-medium">Score</th>
              <th className="px-2 py-2.5 font-medium">Fonte original</th>
              <th className="px-2 py-2.5 font-medium">Visto</th>
              <th className="px-4 py-2.5 text-right font-medium">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-50">
            {items.map((l) => (
              <tr key={l.id} className={l.status === "hidden" ? "bg-rose-50/40 text-ink-400" : "hover:bg-ink-50/40"}>
                <td className="px-4 py-2.5">
                  <Link href={`/imoveis/${l.code}`} className="font-mono text-xs hover:underline">{l.code}</Link>
                </td>
                <td className="max-w-64 truncate px-2">
                  {PROPERTY_TYPES[l.property_type]} · {titleCase(l.neighborhood)} · {titleCase(l.city)}/{l.uf}
                </td>
                <td className="tabular px-2 text-right">{money(l.price)}</td>
                <td className="tabular px-2 text-right text-emerald-700">{percent(l.discount_pct)}</td>
                <td className="tabular px-2 text-right font-semibold">{l.score}</td>
                <td className="px-2">
                  {l.source ? (
                    <a href={l.source.url ?? "#"} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-violet-700 hover:underline">
                      {l.source.source} <span className="font-mono text-xs text-ink-400">#{l.source.external_id}</span> <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="whitespace-nowrap px-2 text-ink-500">{relativeDays(l.first_seen_at)}</td>
                <td className="px-4">
                  <Flags id={l.id} hidden={l.status === "hidden"} featured={l.featured} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination f={f} total={total} pageSize={50} basePath="/admin/imoveis" />
    </div>
  );
}
