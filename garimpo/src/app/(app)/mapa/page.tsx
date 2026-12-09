import Link from "next/link";
import { BrazilTileMap } from "@/components/BrazilTileMap";
import { getUfSummary, requireViewer } from "@/lib/data";
import { UFS } from "@/lib/property";

export const metadata = { title: "Mapa" };

export default async function MapPage() {
  await requireViewer();
  const data = await getUfSummary();
  const ranked = [...data].sort((a, b) => (b.avg_discount ?? 0) - (a.avg_discount ?? 0));
  return (
    <div className="space-y-6">
      <header>
        <h1 className="display text-3xl font-semibold">Onde estão as barganhas</h1>
        <p className="mt-1 text-ink-500">Toque em um estado para ver as oportunidades. Cor mais forte, mais imóveis disponíveis.</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-6">
          <BrazilTileMap data={data} />
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b border-ink-50 px-5 py-4 font-semibold">Ranking por desconto médio</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-ink-500">
              <tr>
                <th className="px-5 py-2 font-medium">Estado</th>
                <th className="px-2 py-2 text-right font-medium">Imóveis</th>
                <th className="px-2 py-2 text-right font-medium">Novos (7d)</th>
                <th className="px-5 py-2 text-right font-medium">Desconto médio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {ranked.map((d) => (
                <tr key={d.uf} className="hover:bg-ink-50/50">
                  <td className="px-5 py-2.5">
                    <Link href={`/imoveis?uf=${d.uf}`} className="font-medium hover:underline">
                      {UFS[d.uf] ?? d.uf}
                    </Link>
                  </td>
                  <td className="tabular px-2 text-right">{d.total.toLocaleString("pt-BR")}</td>
                  <td className="tabular px-2 text-right text-ink-500">{d.new_week || "—"}</td>
                  <td className="tabular px-5 text-right font-semibold text-emerald-700">{d.avg_discount ?? "—"}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
