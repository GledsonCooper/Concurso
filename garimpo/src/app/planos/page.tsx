import Link from "next/link";
import { Check, PartyPopper } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { SubmitButton } from "@/components/SubmitButton";
import { getViewer } from "@/lib/data";
import { PLANS } from "@/lib/config";
import { interestAction } from "@/app/actions";

export const metadata = { title: "Planos" };

const FAQ = [
  ["Quanto custa agora?", "Nada. Durante o beta todo mundo tem acesso completo e gratuito. Queremos sua opinião para construir o melhor produto."],
  ["O que é o preço de fundador?", "Os primeiros 100 investidores que manifestarem interesse pagam R$ 39/mês para sempre, mesmo quando o preço subir."],
  ["Preciso cadastrar cartão?", "Não. Clicar em “quero” apenas reserva sua vaga. Avisaremos por e-mail antes de qualquer cobrança."],
  ["De onde vêm os imóveis?", "De fontes públicas na internet, varridas automaticamente a cada 3 dias e organizadas pelo Garimpo."],
];

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const [viewer, { ok }] = await Promise.all([getViewer(), searchParams]);
  return (
    <div className="min-h-dvh">
      <PublicHeader viewer={viewer} />
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="chip bg-gold-100 px-3 py-1 text-gold-700">Beta gratuito · vagas de fundador abertas</p>
          <h1 className="display mt-4 text-4xl font-semibold sm:text-5xl">Uma boa compra paga anos de assinatura.</h1>
          <p className="mt-4 text-lg text-ink-500">Hoje o acesso é grátis. Reserve agora o seu preço para quando a assinatura for lançada.</p>
        </div>

        {ok && (
          <div className="mx-auto mt-8 flex max-w-xl items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800">
            <PartyPopper className="h-6 w-6 shrink-0" />
            <p className="text-sm">
              <strong>Vaga reservada!</strong> Você será avisado por e-mail antes do lançamento. Enquanto isso, aproveite tudo de graça.
            </p>
          </div>
        )}

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {PLANS.map((p) => {
            const hl = "highlight" in p && p.highlight;
            const founder = p.id === "founder";
            return (
              <div key={p.id} className={`relative flex flex-col rounded-3xl p-7 ${founder ? "bg-ink-900 text-white shadow-2xl lg:-translate-y-3" : "card"} ${hl ? "ring-2 ring-gold-400" : ""}`}>
                {founder && <span className="chip absolute -top-3 left-7 bg-gold-400 px-3 py-1 text-ink-900">Só 100 vagas</span>}
                <h2 className="text-lg font-semibold">{p.name}</h2>
                <p className={`mt-1 text-sm ${founder ? "text-white/60" : "text-ink-500"}`}>{p.blurb}</p>
                <p className="mt-6">
                  <span className="display text-5xl font-semibold">{p.price ? `R$ ${p.price}` : "Grátis"}</span>
                  <span className={`text-sm ${founder ? "text-white/60" : "text-ink-500"}`}>{p.period}</span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className={`h-5 w-5 shrink-0 ${founder ? "text-gold-300" : "text-emerald-600"}`} /> {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  {p.price === 0 ? (
                    <Link href={viewer ? "/imoveis" : "/cadastro"} className="btn-secondary w-full">{viewer ? "Você já tem acesso" : "Criar conta grátis"}</Link>
                  ) : viewer ? (
                    <form action={interestAction}>
                      <input type="hidden" name="plan" value={p.id} />
                      <SubmitButton className={founder ? "btn-gold w-full" : "btn-primary w-full"}>{founder ? "Quero o preço de fundador" : "Quero este plano"}</SubmitButton>
                    </form>
                  ) : (
                    <Link href="/cadastro" className={founder ? "btn-gold w-full" : "btn-primary w-full"}>Criar conta e reservar</Link>
                  )}
                  <p className={`mt-2 text-center text-xs ${founder ? "text-white/40" : "text-ink-400"}`}>{p.price ? "Sem cartão agora. Grátis durante o beta." : " "}</p>
                </div>
              </div>
            );
          })}
        </div>

        <section className="mx-auto mt-20 max-w-3xl">
          <h2 className="display text-center text-3xl font-semibold">Perguntas frequentes</h2>
          <div className="mt-8 divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-white">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {q}
                  <span className="text-ink-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-ink-500">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
