"use client";
import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Calculator, Info } from "lucide-react";
import { money, percent } from "@/lib/format";
import { trackAction } from "@/app/actions";

interface Props {
  price: number;
  marketValue: number | null;
  area: number | null;
  isAuction: boolean;
  propertyType: string;
}

function Field({ label, value, onChange, suffix, step = 1000, hint }: { label: string; value: number; onChange: (v: number) => void; suffix?: string; step?: number; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-xs font-medium text-ink-500">
        {label}
        {hint && (
          <span title={hint}>
            <Info className="h-3 w-3" />
          </span>
        )}
      </span>
      <div className="relative">
        {!suffix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-ink-400">R$</span>}
        <input type="number" step={step} min={0} className={clsx("input tabular py-2", !suffix && "pl-9", suffix && "pr-10")} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-400">{suffix}</span>}
      </div>
    </label>
  );
}

export function InvestmentCalculator({ price, marketValue, area, isAuction, propertyType }: Props) {
  const [tab, setTab] = useState<"flip" | "rent">("flip");
  const tracked = useRef(false);
  const mv = marketValue ?? Math.round(price * 1.3);
  const [buy, setBuy] = useState(price);
  const [itbi, setItbi] = useState(3);
  const [registry, setRegistry] = useState(Math.round(price * 0.015));
  const [auctioneer, setAuctioneer] = useState(isAuction ? 5 : 0);
  const [reno, setReno] = useState(propertyType === "terreno" ? 0 : Math.round(((area ?? 60) * 450) / 1000) * 1000);
  const [debts, setDebts] = useState(0);
  const [months, setMonths] = useState(8);
  const [monthly, setMonthly] = useState(propertyType === "terreno" ? 150 : 700);
  const [sale, setSale] = useState(Math.round(mv / 1000) * 1000);
  const [broker, setBroker] = useState(6);
  const [cdi, setCdi] = useState(11);
  const [rent, setRent] = useState(Math.round((mv * 0.0045) / 50) * 50);
  const [vacancy, setVacancy] = useState(8);

  const r = useMemo(() => {
    const acquisition = buy + (buy * itbi) / 100 + registry + (buy * auctioneer) / 100 + debts;
    const holding = months * monthly;
    const invested = acquisition + reno + holding;
    const saleCosts = (sale * broker) / 100;
    const gross = sale - saleCosts - invested;
    const tax = Math.max(0, gross) * 0.15; // IR sobre ganho de capital (simplificado)
    const profit = gross - tax;
    const roi = (profit / invested) * 100;
    const roiYear = (Math.pow(1 + profit / invested, 12 / Math.max(months, 1)) - 1) * 100;
    const cdiProfit = invested * (Math.pow(1 + (cdi / 100) * 0.85, months / 12) - 1); // CDI líquido de IR aprox.
    const rentNet = rent * 12 * (1 - vacancy / 100) - monthly * 12 * 0.4;
    const yieldGross = ((rent * 12) / (acquisition + reno)) * 100;
    const yieldNet = (rentNet / (acquisition + reno)) * 100;
    const payback = rentNet > 0 ? (acquisition + reno) / rentNet : Infinity;
    return { acquisition, holding, invested, saleCosts, tax, profit, roi, roiYear, cdiProfit, rentNet, yieldGross, yieldNet, payback };
  }, [buy, itbi, registry, auctioneer, debts, months, monthly, reno, sale, broker, cdi, rent, vacancy]);

  const beats = r.profit > r.cdiProfit;

  return (
    <section className="card overflow-hidden" onFocusCapture={() => { if (!tracked.current) { tracked.current = true; trackAction("calculator").catch(() => {}); } }}>
      <div className="flex items-center justify-between border-b border-ink-50 px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Calculator className="h-5 w-5 text-gold-600" /> Calculadora do investidor
        </h2>
        <div className="flex rounded-xl bg-ink-50 p-1 text-sm">
          {(["flip", "rent"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={clsx("rounded-lg px-3 py-1.5 font-medium transition", tab === t ? "bg-white text-ink-900 shadow-sm" : "text-ink-500")}>
              {t === "flip" ? "Comprar e revender" : "Comprar e alugar"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-6 p-5 xl:grid-cols-[1fr_280px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2">
          <Field label="Valor de compra / lance" value={buy} onChange={setBuy} />
          <Field label="ITBI" value={itbi} onChange={setItbi} suffix="%" step={0.5} hint="Imposto municipal de transmissão, normalmente 2% a 3%." />
          <Field label="Escritura e registro" value={registry} onChange={setRegistry} />
          {isAuction && <Field label="Comissão do leiloeiro" value={auctioneer} onChange={setAuctioneer} suffix="%" step={0.5} />}
          <Field label="Dívidas (IPTU, condomínio)" value={debts} onChange={setDebts} hint="Confira no edital quem paga débitos anteriores." />
          <Field label="Reforma" value={reno} onChange={setReno} />
          {tab === "flip" ? (
            <>
              <Field label="Meses até vender" value={months} onChange={setMonths} suffix="meses" step={1} />
              <Field label="Custo mensal parado" value={monthly} onChange={setMonthly} step={50} hint="Condomínio + IPTU + contas enquanto o imóvel não é vendido." />
              <Field label="Preço de venda" value={sale} onChange={setSale} hint="Sugestão: valor de mercado estimado pela mediana da região." />
              <Field label="Corretagem na venda" value={broker} onChange={setBroker} suffix="%" step={0.5} />
              <Field label="CDI para comparar" value={cdi} onChange={setCdi} suffix="% a.a." step={0.25} />
            </>
          ) : (
            <>
              <Field label="Aluguel mensal" value={rent} onChange={setRent} step={50} hint="Sugestão: 0,45% do valor de mercado ao mês." />
              <Field label="Vacância" value={vacancy} onChange={setVacancy} suffix="%" step={1} />
              <Field label="Condomínio + IPTU mensal" value={monthly} onChange={setMonthly} step={50} />
            </>
          )}
        </div>

        <div className={clsx("rounded-2xl p-5 text-white", tab === "flip" ? (r.profit > 0 ? "bg-ink-900" : "bg-rose-900") : "bg-ink-900")}>
          {tab === "flip" ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wider text-white/50">Lucro líquido estimado</p>
              <p className="tabular display mt-1 text-4xl font-semibold text-gold-300">{money(r.profit)}</p>
              <p className="mt-1 text-sm text-white/70">
                <strong className="text-white">{percent(r.roi)}</strong> em {months} meses · {percent(r.roiYear)} ao ano
              </p>
              <dl className="mt-5 space-y-1.5 text-sm">
                <Row k="Aquisição com custos" v={money(r.acquisition)} />
                <Row k="Reforma" v={money(reno)} />
                <Row k={`Custo parado (${months} m)`} v={money(r.holding)} />
                <Row k="Total investido" v={money(r.invested)} strong />
                <Row k="Corretagem" v={`− ${money(r.saleCosts)}`} />
                <Row k="IR (15% do ganho)" v={`− ${money(r.tax)}`} />
              </dl>
              <div className={clsx("mt-4 rounded-xl px-3 py-2 text-sm", beats ? "bg-emerald-500/15 text-emerald-200" : "bg-white/10 text-white/80")}>
                {beats ? "✓ Rende mais que o CDI" : "✗ Rende menos que o CDI"} no mesmo período ({money(r.cdiProfit)})
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-medium uppercase tracking-wider text-white/50">Rentabilidade líquida</p>
              <p className="tabular display mt-1 text-4xl font-semibold text-gold-300">{percent(r.yieldNet)} <span className="text-lg text-white/60">a.a.</span></p>
              <p className="mt-1 text-sm text-white/70">{(r.yieldNet / 12).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% ao mês</p>
              <dl className="mt-5 space-y-1.5 text-sm">
                <Row k="Investimento total" v={money(r.acquisition + reno)} strong />
                <Row k="Rentabilidade bruta" v={`${percent(r.yieldGross)} a.a.`} />
                <Row k="Renda líquida anual" v={money(r.rentNet)} />
                <Row k="Retorno do capital" v={Number.isFinite(r.payback) ? `${r.payback.toFixed(1).replace(".", ",")} anos` : "—"} />
              </dl>
              <p className="mt-4 rounded-xl bg-white/10 px-3 py-2 text-xs text-white/70">Mais a valorização: o imóvel foi comprado {percent(((mv - price) / mv) * 100)} abaixo do mercado estimado.</p>
            </>
          )}
        </div>
      </div>
      <p className="border-t border-ink-50 px-5 py-3 text-xs text-ink-400">Simulação simplificada para apoiar a decisão. Confirme custos, débitos e regras no edital e com seu contador.</p>
    </section>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={clsx("flex justify-between gap-3", strong && "border-t border-white/10 pt-1.5 font-semibold")}>
      <dt className="text-white/60">{k}</dt>
      <dd className="tabular whitespace-nowrap">{v}</dd>
    </div>
  );
}
