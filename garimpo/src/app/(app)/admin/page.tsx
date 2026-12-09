import Link from "next/link";
import { Activity, Database, Eye, Heart, Search, Sparkles, Users } from "lucide-react";
import { getAdminOverview, requireAdmin } from "@/lib/data";
import { dateTimeBR, money, percent, titleCase } from "@/lib/format";
import { PLANS } from "@/lib/config";
import { BarChart } from "@/components/BarChart";
import { RunScrapeButton } from "./RunScrapeButton";

export const metadata = { title: "Admin" };

const EVENT_LABELS: Record<string, string> = {
  view_listing: "Imóveis abertos",
  search: "Buscas com filtro",
  favorite: "Salvos na carteira",
  calculator: "Uso da calculadora",
  save_search: "Radares criados",
  plan_interest: "Interesse em assinar",
};

export default async function AdminPage() {
  await requireAdmin();
  const o = await getAdminOverview();
  const interested = o.interest.reduce((s, i) => s + i.count, 0);
  const conversion = o.users ? (interested / o.users) * 100 : 0;
  const lastRun = o.runs[0];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-violet-700">Área do administrador</p>
          <h1 className="display text-3xl font-semibold">Validação do MVP</h1>
          <p className="mt-1 text-ink-500">As métricas que dizem se vale a pena começar a cobrar.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/imoveis" className="btn-secondary">
            <Database className="h-4 w-4" /> Imóveis e fontes
          </Link>
          <RunScrapeButton />
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<Users className="h-4 w-4" />} label="Usuários cadastrados" value={o.users.toLocaleString("pt-BR")} />
        <Kpi icon={<Activity className="h-4 w-4" />} label="Ativos nos últimos 7 dias" value={o.active7d.toLocaleString("pt-BR")} sub={o.users ? `${percent((o.active7d / o.users) * 100)} da base` : undefined} />
        <Kpi icon={<Sparkles className="h-4 w-4" />} label="Querem assinar" value={interested.toLocaleString("pt-BR")} sub={`${percent(conversion)} dos usuários`} highlight />
        <Kpi icon={<Database className="h-4 w-4" />} label="Imóveis ativos" value={o.listings.active.toLocaleString("pt-BR")} sub={`${o.listings.removed} saíram do ar · ${o.listings.hidden} ocultos`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-5">
          <h2 className="font-semibold">Cadastros por dia</h2>
          <p className="mb-4 text-sm text-ink-500">Últimos 30 dias · {o.signups.reduce((s, d) => s + d.count, 0)} novos</p>
          <BarChart data={o.signups.map((d) => ({ label: new Date(d.day + "T12:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }), value: d.count }))} />
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Intenção de compra</h2>
          <p className="mb-4 text-sm text-ink-500">Cliques em “quero assinar” na página de planos</p>
          <ul className="space-y-3">
            {PLANS.filter((p) => p.price > 0).map((p) => {
              const n = o.interest.find((i) => i.plan === p.id)?.count ?? 0;
              return (
                <li key={p.id}>
                  <div className="flex justify-between text-sm">
                    <span>
                      {p.name} <span className="text-ink-400">· R$ {p.price}{p.period}</span>
                    </span>
                    <strong className="tabular">{n}</strong>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-50">
                    <div className="h-full rounded-r-[4px] bg-gold-500" style={{ width: `${interested ? (n / interested) * 100 : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 rounded-xl bg-ink-50 p-3 text-xs text-ink-500">
            Receita potencial se todos converterem: <strong className="text-ink-900">{money(o.interest.reduce((s, i) => s + i.count * (PLANS.find((p) => p.id === i.plan)?.price ?? 0), 0))}/mês</strong>
          </p>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Engajamento (7 dias)</h2>
          <ul className="mt-4 space-y-2">
            {o.events7d.map((e) => (
              <li key={e.type} className="flex items-center justify-between rounded-xl bg-ink-50/60 px-3 py-2 text-sm">
                <span className="flex items-center gap-2 text-ink-700">
                  {e.type === "view_listing" ? <Eye className="h-4 w-4" /> : e.type === "favorite" ? <Heart className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                  {EVENT_LABELS[e.type] ?? e.type}
                </span>
                <strong className="tabular">{e.count.toLocaleString("pt-BR")}</strong>
              </li>
            ))}
            {o.events7d.length === 0 && <li className="text-sm text-ink-400">Sem eventos ainda.</li>}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Imóveis mais vistos (7 dias)</h2>
          <ul className="mt-4 divide-y divide-ink-50">
            {o.topViewed.map(({ listing: l, views }) => (
              <li key={l.id}>
                <Link href={`/imoveis/${l.code}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-gold-700">
                  <span className="truncate">
                    <span className="font-mono text-xs text-ink-400">{l.code}</span> {titleCase(l.neighborhood)} · {titleCase(l.city)}/{l.uf}
                  </span>
                  <span className="tabular shrink-0 text-ink-500">{views} views</span>
                </Link>
              </li>
            ))}
            {o.topViewed.length === 0 && <li className="py-2 text-sm text-ink-400">Sem visualizações ainda.</li>}
          </ul>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-50 px-5 py-4">
          <h2 className="font-semibold">Coletas automáticas (a cada 3 dias)</h2>
          {lastRun && <span className="text-sm text-ink-500">Última: {dateTimeBR(lastRun.started_at)}</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-ink-500">
              <tr>
                <th className="px-5 py-2 font-medium">Início</th>
                <th className="px-2 py-2 font-medium">Fonte</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 text-right font-medium">Coletados</th>
                <th className="px-2 py-2 text-right font-medium">Novos</th>
                <th className="px-2 py-2 text-right font-medium">Saíram</th>
                <th className="px-2 py-2 text-right font-medium">Baixaram</th>
                <th className="px-5 py-2 text-right font-medium">Alertas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {o.runs.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-2.5">{dateTimeBR(r.started_at)}</td>
                  <td className="px-2"><code className="text-xs">{r.source}</code></td>
                  <td className="px-2">
                    <span title={r.error ?? ""} className={`chip ${r.status === "success" ? "bg-emerald-50 text-emerald-700" : r.status === "partial" ? "bg-amber-50 text-amber-700" : r.status === "running" ? "bg-sky-50 text-sky-700" : "bg-rose-50 text-rose-700"}`}>
                      {{ success: "ok", partial: "parcial", running: "rodando", error: "erro" }[r.status]}
                    </span>
                  </td>
                  <td className="tabular px-2 text-right">{r.stats?.fetched?.toLocaleString("pt-BR") ?? "—"}</td>
                  <td className="tabular px-2 text-right text-emerald-700">{r.stats?.inserted ?? "—"}</td>
                  <td className="tabular px-2 text-right">{r.stats?.removed ?? "—"}</td>
                  <td className="tabular px-2 text-right">{r.stats?.price_drops ?? "—"}</td>
                  <td className="tabular px-5 text-right">{r.stats?.alerts_sent ?? "—"}</td>
                </tr>
              ))}
              {o.runs.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-6 text-center text-ink-400">Nenhuma coleta ainda. Rode a primeira pelo botão acima ou pelo GitHub Actions.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Kpi({ icon, label, value, sub, highlight }: { icon: React.ReactNode; label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "bg-ink-900 text-white" : "card"}`}>
      <p className={`flex items-center gap-1.5 text-xs font-medium ${highlight ? "text-gold-300" : "text-ink-500"}`}>
        {icon} {label}
      </p>
      <p className="tabular display mt-1 text-3xl font-semibold">{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${highlight ? "text-white/60" : "text-ink-400"}`}>{sub}</p>}
    </div>
  );
}
