"use client";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ClipboardCheck, Check } from "lucide-react";

const ITEMS = [
  ["edital", "Ler o edital ou as condições de venda", "Quem paga débitos, prazo de pagamento, se aceita financiamento."],
  ["matricula", "Puxar a matrícula atualizada no cartório", "Confira proprietário, penhoras, usufruto e averbações."],
  ["ocupacao", "Verificar se o imóvel está ocupado", "Imóvel ocupado pode exigir ação de imissão na posse (meses e custo)."],
  ["debitos", "Consultar IPTU e condomínio em atraso", "Peça a certidão na prefeitura e a declaração do síndico."],
  ["visita", "Visitar a rua e o entorno", "Mesmo sem entrar: estado da fachada, vizinhança, comércio, transporte."],
  ["preco", "Validar o preço com 3 anúncios parecidos", "Mesmo bairro, metragem e padrão: confirme a margem real."],
  ["caixa", "Ter o dinheiro ou a carta de crédito prontos", "Na compra direta, quem fecha primeiro leva."],
] as const;

export function DueDiligence({ code }: { code: string }) {
  const key = `garimpo:dd:${code}`;
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {}
  }, [key]);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  const pct = Math.round((done.length / ITEMS.length) * 100);
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <ClipboardCheck className="h-5 w-5 text-gold-600" /> Checklist antes do lance
        </h2>
        <span className="tabular text-sm font-semibold text-ink-500">{done.length}/{ITEMS.length}</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-50">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 space-y-1">
        {ITEMS.map(([id, title, hint]) => {
          const on = done.includes(id);
          return (
            <li key={id}>
              <button onClick={() => toggle(id)} className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-ink-50">
                <span className={clsx("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition", on ? "border-emerald-500 bg-emerald-500 text-white" : "border-ink-200")}>
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
                <span>
                  <span className={clsx("block text-sm font-medium", on && "text-ink-400 line-through")}>{title}</span>
                  <span className="block text-xs text-ink-500">{hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
