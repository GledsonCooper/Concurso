import Link from "next/link";
import { ArrowRight, Bell, Briefcase, Calculator, EyeOff, Gauge, Lock, Map, TrendingDown, Zap } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PropertyArt } from "@/components/PropertyArt";
import { ScoreRing } from "@/components/ScoreRing";
import { Logo } from "@/components/Logo";
import { getPublicStats, getTeasers, getViewer } from "@/lib/data";
import { moneyShort, money, percent, relativeDays, titleCase } from "@/lib/format";
import { BRAND, SCRAPE_INTERVAL_DAYS } from "@/lib/config";
import { PROPERTY_TYPES } from "@/lib/property";

export const revalidate = 600;

export default async function Home() {
  const [viewer, stats, teasers] = await Promise.all([getViewer(), getPublicStats(), getTeasers()]);
  const cta = viewer ? "/imoveis" : "/cadastro";

  return (
    <div className="overflow-x-hidden">
      {/* HERO */}
      <section className="relative bg-ink-900 text-white">
        <div className="grain absolute inset-0 opacity-50" />
        <div className="absolute -left-40 top-20 h-[28rem] w-[28rem] rounded-full bg-gold-500/15 blur-3xl" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <PublicHeader viewer={viewer} dark />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-24 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-gold-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {stats.last_update ? <>Atualizado {relativeDays(stats.last_update)} · {stats.new_week} novos esta semana</> : <>Primeira varredura em andamento</>}
            </p>
            <h1 className="display mt-6 text-5xl font-medium leading-[1.02] sm:text-6xl lg:text-7xl">
              Imóveis <em className="font-normal text-gold-300">bem abaixo</em> do preço de mercado.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/70">
              O {BRAND.name} varre a internet a cada {SCRAPE_INTERVAL_DAYS} dias, encontra os imóveis mais baratos do Brasil e dá uma nota de 0 a 100 para cada oportunidade. Você só escolhe.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={cta} className="btn-gold px-6 py-3.5 text-base">
                Ver as oportunidades <ArrowRight className="h-5 w-5" />
              </Link>
              <Link href="#como-funciona" className="btn px-6 py-3.5 text-base text-white hover:bg-white/10">Como funciona</Link>
            </div>
            <p className="mt-4 text-sm text-white/40">Grátis durante o beta · entre com Google em 5 segundos</p>

            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-8">
              <div>
                <dt className="text-xs text-white/50">Imóveis no radar</dt>
                <dd className="tabular display mt-1 text-3xl text-white">{stats.active.toLocaleString("pt-BR")}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">Desconto médio</dt>
                <dd className="tabular display mt-1 text-3xl text-emerald-300">{percent(stats.avg_discount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">Abaixo da avaliação</dt>
                <dd className="tabular display mt-1 text-3xl text-gold-300">{moneyShort(stats.savings)}</dd>
              </div>
            </dl>
          </div>

          {/* vitrine borrada com imóveis reais */}
          {teasers.length === 0 ? (
            <div className="flex items-center justify-center rounded-3xl border border-white/10 bg-white/5 p-10 text-center">
              <div>
                <p className="display text-2xl">A primeira varredura está rodando</p>
                <p className="mt-2 text-sm text-white/60">Os imóveis aparecem aqui assim que a coleta terminar. Crie sua conta para ser avisado.</p>
              </div>
            </div>
          ) : (
          <div className="relative">
            <div className="grid grid-cols-2 gap-4 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
              {teasers.slice(0, 6).map((t, i) => (
                <div key={i} className={`rounded-2xl bg-white text-ink-900 shadow-2xl animate-rise ${i % 2 ? "translate-y-8" : ""}`} style={{ animationDelay: `${i * 80}ms` }}>
                  <div className="relative aspect-[16/10]">
                    <div className="absolute inset-0 overflow-hidden rounded-t-2xl"><PropertyArt type={t.property_type} seed={`${t.city}${i}`} /></div>
                    {t.discount_pct && <span className="chip absolute left-2.5 top-2.5 bg-emerald-500 text-white">−{percent(t.discount_pct)}</span>}
                    <ScoreRing score={t.score} size={40} light className="absolute -bottom-4 right-2.5" />
                  </div>
                  <div className="p-3">
                    <p className="text-xs text-ink-500">{PROPERTY_TYPES[t.property_type]} · {titleCase(t.city)}/{t.uf}</p>
                    <p className="tabular font-bold blur-[5px] select-none">{money(t.price)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-6 flex justify-center">
              <Link href={cta} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink-900 shadow-xl transition hover:scale-105">
                <Lock className="h-4 w-4" /> Entre para ver preços e endereços
              </Link>
            </div>
          </div>
          )}
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="mx-auto max-w-7xl scroll-mt-10 px-5 py-24 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-gold-700">Como funciona</p>
        <h2 className="display mt-2 max-w-2xl text-4xl font-semibold sm:text-5xl">Nós garimpamos. Você compra bem.</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            ["01", "Varremos a internet", `A cada ${SCRAPE_INTERVAL_DAYS} dias nosso robô percorre portais, vendas diretas e leilões de todo o Brasil e junta tudo num só lugar.`],
            ["02", "Calculamos o Score", "Cada imóvel recebe uma nota de 0 a 100: desconto sobre a avaliação, preço por m² contra a região, financiamento, FGTS e queda de preço."],
            ["03", "Você recebe o alerta", "Crie radares (ex.: “apê em Curitiba até 250 mil”) e receba por e-mail as novidades antes de todo mundo."],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-7">
              <span className="display text-5xl font-light text-gold-400">{n}</span>
              <h3 className="mt-4 text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-ink-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 className="display max-w-2xl text-4xl font-semibold sm:text-5xl">Feito para quem investe, não para quem só olha.</h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-ink-100 bg-ink-100 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [Gauge, "Score Garimpo", "Uma nota objetiva para comparar um apê em Recife com uma casa em Joinville."],
              [Calculator, "Calculadora de lucro", "ITBI, cartório, leiloeiro, reforma, corretagem e IR. Veja o lucro líquido e compare com o CDI."],
              [Bell, "Radares com alerta", "Salve buscas e receba e-mail quando aparecer imóvel novo que encaixa no seu perfil."],
              [Briefcase, "Carteira de negociação", "Do “gostei” à escritura: etapas, anotações e lance máximo de cada imóvel."],
              [TrendingDown, "Histórico de preço", "Saiba quando um imóvel baixou de preço e quanto. O vendedor está com pressa?"],
              [Map, "Mapa das barganhas", "Descubra quais estados e cidades concentram os maiores descontos agora."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Gauge;
              return (
                <div key={t as string} className="bg-white p-7">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-50 text-gold-700">
                    <I className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{t as string}</h3>
                  <p className="mt-1.5 text-sm text-ink-500">{d as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DIFERENCIAL */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2">
        <div>
          <h2 className="display text-4xl font-semibold sm:text-5xl">Uma caçada que levaria horas, pronta em segundos.</h2>
          <p className="mt-4 text-lg text-ink-500">
            Encontrar uma barganha de verdade exige abrir dezenas de sites, planilhas e editais. O Garimpo faz esse trabalho por você e entrega só o que vale a pena olhar.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              [Zap, "Novidades a cada 3 dias", "Imóvel bom some rápido. Quem vê primeiro, compra."],
              [EyeOff, "Curadoria limpa", "Sem anúncios repetidos, sem imóvel que já foi vendido: o que sai do ar, sai daqui também."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Zap;
              return (
                <li key={t as string} className="flex gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-900 text-gold-300">
                    <I className="h-5 w-5" />
                  </span>
                  <span>
                    <strong className="block">{t as string}</strong>
                    <span className="text-ink-500">{d as string}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card relative overflow-hidden p-6">
          <div className="flex items-center gap-4">
            <ScoreRing score={100} size={84} />
            <div>
              <p className="chip bg-emerald-600 text-white">0 a 100</p>
              <p className="display mt-1 text-2xl font-semibold">Como o Score é calculado</p>
              <p className="text-sm text-ink-500">Pesos de cada critério na nota final</p>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {[["Desconto sobre a avaliação", 45, 45], ["Preço/m² contra a região", 30, 45], ["Financiamento e FGTS", 12, 45], ["Facilidade de compra", 8, 45], ["Queda recente de preço", 5, 45]].map(([l, v, m]) => (
              <div key={l as string}>
                <div className="flex justify-between text-sm">
                  <span>{l}</span>
                  <span className="tabular text-ink-500">até {v} pts</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-50">
                  <div className="h-full rounded-full bg-gold-500" style={{ width: `${((v as number) / (m as number)) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24 sm:px-8">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-ink-900 px-8 py-16 text-center text-white">
          <div className="grain absolute inset-0 opacity-50" />
          <div className="absolute left-1/2 top-0 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-gold-500/20 blur-3xl" />
          <div className="relative">
            <h2 className="display text-4xl font-semibold sm:text-5xl">Entre no beta enquanto é grátis.</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/70">Os primeiros 100 investidores garantem o preço de fundador para sempre quando lançarmos a assinatura.</p>
            <Link href={cta} className="btn-gold mt-8 px-7 py-3.5 text-base">
              Criar minha conta grátis <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-100 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-sm text-ink-500 sm:flex-row sm:px-8">
          <Logo />
          <p>As informações são reunidas de fontes públicas e podem mudar. Confirme tudo antes de comprar.</p>
          <p>© {new Date().getFullYear()} {BRAND.name}</p>
        </div>
      </footer>
    </div>
  );
}
