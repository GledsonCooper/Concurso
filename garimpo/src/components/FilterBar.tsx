"use client";
import { useRouter, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal, X, Loader2, Radar } from "lucide-react";
import clsx from "clsx";
import { filtersToRecord, SORTS, type Filters } from "@/lib/filters";
import { PROPERTY_TYPES, SALE_MODES, UFS } from "@/lib/property";
import { saveSearchAction } from "@/app/actions";

const PRICE_STEPS = [100000, 150000, 200000, 300000, 500000, 800000, 1500000];
const DISCOUNTS = [20, 30, 40, 50];

export function FilterBar({ initial, total }: { initial: Filters; total: number }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [f, setF] = useState<Filters>(initial);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const apply = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch, page: 1 };
    setF(next);
    setSaved(null);
    start(() => router.push(`${path}?${new URLSearchParams(filtersToRecord(next))}`, { scroll: false }));
  };
  const reset = () => apply({ q: undefined, uf: undefined, city: undefined, type: undefined, mode: undefined, minPrice: undefined, maxPrice: undefined, minDiscount: undefined, minBedrooms: undefined, minScore: undefined, financing: undefined, fgts: undefined, isNew: undefined, dropped: undefined });
  const active = Object.keys(filtersToRecord({ ...f, sort: "score" })).length;
  const extra = [f.mode, f.minBedrooms, f.minScore, f.financing, f.fgts, f.isNew, f.dropped, f.city].filter(Boolean).length;

  const saveRadar = () =>
    start(async () => {
      const r = await saveSearchAction(filtersToRecord({ ...f, sort: "score" }));
      setSaved(r.name);
    });

  return (
    <div className="card sticky top-16 z-30 p-3 sm:p-4">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ q: f.q });
          }}
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input className="input pl-10" placeholder="Bairro, cidade, rua ou código GRM-…" value={f.q ?? ""} onChange={(e) => setF({ ...f, q: e.target.value || undefined })} />
        </form>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select className="input sm:w-40" value={f.uf ?? ""} onChange={(e) => apply({ uf: e.target.value || undefined, city: undefined })} aria-label="Estado">
            <option value="">Todo o Brasil</option>
            {Object.entries(UFS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select className="input sm:w-40" value={f.maxPrice ?? ""} onChange={(e) => apply({ maxPrice: e.target.value ? Number(e.target.value) : undefined })} aria-label="Preço máximo">
            <option value="">Qualquer preço</option>
            {PRICE_STEPS.map((p) => (
              <option key={p} value={p}>
                até {p >= 1e6 ? `R$ ${(p / 1e6).toLocaleString("pt-BR")} mi` : `R$ ${p / 1000} mil`}
              </option>
            ))}
          </select>
          <select className="input sm:w-44" value={f.minDiscount ?? ""} onChange={(e) => apply({ minDiscount: e.target.value ? Number(e.target.value) : undefined })} aria-label="Desconto mínimo">
            <option value="">Qualquer desconto</option>
            {DISCOUNTS.map((d) => (
              <option key={d} value={d}>
                {d}% ou mais
              </option>
            ))}
          </select>
          <button type="button" onClick={() => setOpen(!open)} className={clsx("btn-secondary", (open || extra > 0) && "border-ink-900")}>
            <SlidersHorizontal className="h-4 w-4" /> Filtros{extra > 0 && <span className="chip bg-ink-900 px-1.5 text-white">{extra}</span>}
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
        {[["", "Todos"], ...Object.entries(PROPERTY_TYPES).filter(([k]) => k !== "outro")].map(([k, v]) => (
          <button key={k} onClick={() => apply({ type: (k || undefined) as Filters["type"] })} className={clsx("chip shrink-0 border px-3 py-1.5 text-sm transition", (f.type ?? "") === k ? "border-ink-900 bg-ink-900 text-white" : "border-ink-100 bg-white text-ink-700 hover:border-ink-200")}>
            {v}
          </button>
        ))}
        <span className="mx-1 w-px shrink-0 bg-ink-100" />
        <Toggle on={!!f.isNew} onClick={() => apply({ isNew: !f.isNew || undefined })}>✨ Novos</Toggle>
        <Toggle on={!!f.dropped} onClick={() => apply({ dropped: !f.dropped || undefined })}>📉 Baixaram</Toggle>
        <Toggle on={!!f.financing} onClick={() => apply({ financing: !f.financing || undefined })}>🏦 Financiável</Toggle>
        <Toggle on={(f.minScore ?? 0) >= 80} onClick={() => apply({ minScore: (f.minScore ?? 0) >= 80 ? undefined : 80 })}>🔥 Imperdíveis</Toggle>
      </div>

      {open && (
        <div className="mt-3 grid gap-3 border-t border-ink-50 pt-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label">Cidade</label>
            <input className="input" placeholder="ex.: Curitiba" defaultValue={f.city ? f.city.toLowerCase() : ""} onBlur={(e) => e.target.value.trim().toUpperCase() !== (f.city ?? "") && apply({ city: e.target.value.trim().toUpperCase() || undefined })} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          </div>
          <div>
            <label className="label">Modalidade</label>
            <select className="input" value={f.mode ?? ""} onChange={(e) => apply({ mode: (e.target.value || undefined) as Filters["mode"] })}>
              <option value="">Todas</option>
              {Object.entries(SALE_MODES).filter(([k]) => k !== "outro").map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Quartos</label>
            <div className="flex gap-1">
              {[undefined, 1, 2, 3, 4].map((n) => (
                <button key={n ?? 0} onClick={() => apply({ minBedrooms: n })} className={clsx("btn flex-1 border px-0", f.minBedrooms === n ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white text-ink-700")}>
                  {n ? `${n}+` : "—"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Preço mínimo</label>
            <input className="input" type="number" step={10000} placeholder="R$" defaultValue={f.minPrice ?? ""} onBlur={(e) => apply({ minPrice: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
          <div className="flex flex-col justify-end gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input type="checkbox" className="h-4 w-4 accent-ink-900" checked={!!f.fgts} onChange={() => apply({ fgts: !f.fgts || undefined })} /> Aceita FGTS
            </label>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink-50 pt-3 text-sm">
        <p className="flex items-center gap-2 text-ink-500">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <strong className="tabular text-ink-900">{total.toLocaleString("pt-BR")}</strong> oportunidades
          {active > 0 && (
            <button onClick={reset} className="ml-1 inline-flex items-center gap-1 text-ink-500 underline-offset-2 hover:text-ink-900 hover:underline">
              <X className="h-3.5 w-3.5" /> limpar
            </button>
          )}
        </p>
        <div className="flex items-center gap-2">
          {active > 0 &&
            (saved ? (
              <span className="text-sm font-medium text-emerald-700">Radar “{saved}” salvo ✓</span>
            ) : (
              <button onClick={saveRadar} className="btn-ghost py-1.5 text-gold-700 hover:text-gold-700">
                <Radar className="h-4 w-4" /> Criar alerta desta busca
              </button>
            ))}
          <select className="input w-auto py-1.5" value={f.sort} onChange={(e) => apply({ sort: e.target.value as Filters["sort"] })} aria-label="Ordenar">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={clsx("chip shrink-0 border px-3 py-1.5 text-sm transition", on ? "border-gold-500 bg-gold-50 text-gold-700" : "border-ink-100 bg-white text-ink-700 hover:border-ink-200")}>
      {children}
    </button>
  );
}
