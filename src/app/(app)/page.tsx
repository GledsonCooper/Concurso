import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, CalendarDays, ClipboardList, Layers, PlayCircle, RotateCcw, Shuffle, Target } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { QUESTIONS, TOPICS } from "@/lib/questions";
import { EXAM, SUBJECTS } from "@/lib/subjects";
import { bySubject, byTopic, weakTopics, type AnswerLike } from "@/lib/analysis";
import type { SessionRow } from "@/lib/types";
import { EvolutionLine, SubjectBars } from "@/components/Charts";
import { ScoreChip } from "@/components/ScoreChip";
import { fetchAll } from "@/lib/fetchAll";

const topicMap = new Map(TOPICS.map((t) => [t.code, t]));

export default async function Dashboard() {
  const { supabase, user } = await requireUser();
  const [{ data: answersData }, { data: sessionsData }, { data: latest }] = await Promise.all([
    fetchAll((from, to) => supabase.from("answers").select("question_id, subject, topic, is_correct, answered_at").eq("user_id", user.id).order("id").range(from, to)),
    supabase.from("quiz_sessions").select("*").eq("user_id", user.id).order("started_at", { ascending: false }).limit(200),
    fetchAll((from, to) => supabase.from("latest_answers").select("question_id, subject, is_correct").range(from, to)),
  ]);
  const answers = (answersData || []) as (AnswerLike & { answered_at: string })[];
  const sessions = (sessionsData || []) as SessionRow[];
  const name = ((user.user_metadata?.full_name as string) || "").split(" ")[0];

  const total = answers.length;
  const correct = answers.filter((a) => a.is_correct).length;
  const pct = total ? Math.round((correct / total) * 1000) / 10 : 0;
  const distinct = new Set(answers.map((a) => a.question_id)).size;
  const pendingWrong = (latest || []).filter((l) => !l.is_correct).length;
  const finished = sessions.filter((s) => s.finished_at);
  const open = sessions.find((s) => !s.finished_at);
  const fullExams = finished.filter((s) => s.mode === "completo");
  const bestFull = fullExams.reduce((m, s) => Math.max(m, Number(s.score) || 0), 0);

  const subj = bySubject(answers);
  const coverage = SUBJECTS.map((s) => {
    const bank = QUESTIONS.filter((q) => q.subject === s.id).length;
    const done = new Set(answers.filter((a) => a.subject === s.id).map((a) => a.question_id)).size;
    return { ...s, bank, done };
  });
  const evolution = [...finished]
    .reverse()
    .slice(-20)
    .map((s) => ({
      label: new Date(s.started_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      pct: s.total ? Math.round(((s.correct || 0) / s.total) * 100) : 0,
      title: s.title,
    }));
  const weak = weakTopics(byTopic(answers, topicMap), 3, 6);

  const daysLeft = Math.ceil((new Date(`${EXAM.date}T08:00:00-03:00`).getTime() - Date.now()) / 86_400_000);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Olá{name ? `, ${name}` : ""}!</h1>
          <p className="text-sm text-slate-500">Agente Administrativo • Prefeitura de Curitiba • FAFIPA</p>
        </div>
        {daysLeft >= 0 && (
          <span className="chip gap-1.5 bg-brand-50 px-3 py-1.5 text-sm text-brand-700">
            <CalendarDays className="h-4 w-4" />
            {daysLeft === 0 ? "A prova é hoje!" : `${daysLeft} dia${daysLeft > 1 ? "s" : ""} para a prova (13/12)`}
          </span>
        )}
      </div>

      {open && (
        <Link href={`/simulado/${open.id}`} className="card flex items-center gap-4 border-brand-200 bg-brand-50/60 p-4 transition hover:bg-brand-50">
          <PlayCircle className="h-9 w-9 shrink-0 text-brand-600" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">Continuar: {open.title}</p>
            <p className="text-sm text-slate-500">Questão {open.current_index + 1} de {open.total}</p>
          </div>
          <ArrowRight className="h-5 w-5 text-brand-600" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Questões respondidas" value={total} hint={`${distinct} de ${QUESTIONS.length} questões diferentes`} />
        <Kpi label="Acerto geral" value={`${pct}%`} hint={total ? `${correct} acertos` : "Comece um simulado"} tone={total ? (pct >= 60 ? "ok" : "bad") : undefined} />
        <Kpi label="Simulados concluídos" value={finished.length} hint={fullExams.length ? `Melhor nota: ${bestFull.toFixed(1)}` : "Nenhum completo ainda"} />
        <Kpi label="Erradas para refazer" value={pendingWrong} hint="Última resposta errada" tone={pendingWrong ? "warn" : undefined} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <QuickStart href="/novo?mode=completo" icon={ClipboardList} title="Simulado completo" desc="40 questões • 4h" primary />
        <QuickStart href="/novo?mode=materia" icon={Layers} title="Por matéria" desc="Foque num tópico" />
        <QuickStart href="/novo?mode=aleatorio" icon={Shuffle} title="Aleatório" desc="Mistura de tudo" />
        <QuickStart href="/novo?mode=erradas" icon={RotateCcw} title="Refazer erradas" desc={`${pendingWrong} pendentes`} />
      </div>

      {total === 0 ? (
        <div className="card p-8 text-center">
          <Target className="mx-auto h-10 w-10 text-brand-500" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">Seu painel aparece aqui</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Responda algumas questões para ver seu acerto por matéria, sua evolução e os tópicos que precisam de reforço.
          </p>
          <Link href="/novo" className="btn-primary mt-5">Fazer o primeiro simulado</Link>
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Acerto por matéria</h2>
              <p className="text-xs text-slate-500">Linha tracejada = 60%, a nota mínima</p>
              <SubjectBars data={subj.map((s) => ({ label: s.label, pct: s.pct, total: s.total, color: s.color }))} />
            </section>
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Evolução nos simulados</h2>
              <p className="text-xs text-slate-500">% de acerto em cada simulado concluído</p>
              {evolution.length >= 2 ? (
                <EvolutionLine data={evolution} />
              ) : (
                <p className="flex h-60 items-center justify-center text-sm text-slate-400">Conclua pelo menos 2 simulados para ver o gráfico.</p>
              )}
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Pontos a reforçar</h2>
              <p className="text-xs text-slate-500">Tópicos com mais erros, considerando o peso da matéria na prova</p>
              {weak.length ? (
                <ul className="mt-4 space-y-3">
                  {weak.map((t) => (
                    <li key={t.code} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{t.title}</p>
                        <p className="text-xs text-slate-500">
                          {t.correct}/{t.total} acertos ({Math.round(t.pct)}%){t.page ? ` • apostila p. ${t.page}` : ""}
                        </p>
                      </div>
                      <Link href={`/novo?mode=materia&subject=${t.subject}&topic=${t.code}`} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
                        Treinar
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-500">Nenhum tópico abaixo de 75% com pelo menos 3 respostas. Continue assim!</p>
              )}
            </section>
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Cobertura do banco de questões</h2>
              <ul className="mt-4 space-y-3">
                {coverage.map((c) => (
                  <li key={c.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-700">{c.label}</span>
                      <span className="text-slate-500">{c.done}/{c.bank}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full" style={{ width: `${(c.done / c.bank) * 100}%`, background: c.color }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Últimos simulados</h2>
              <Link href="/historico" className="text-sm font-medium text-brand-600 hover:underline">Ver todos</Link>
            </div>
            <ul className="mt-3 divide-y divide-slate-100">
              {finished.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <Link href={`/simulado/${s.id}/resultado`} className="flex items-center gap-3 py-3 hover:opacity-80">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">{s.title}</p>
                      <p className="text-xs text-slate-500">{new Date(s.started_at).toLocaleDateString("pt-BR")} • {s.total} questões</p>
                    </div>
                    <ScoreChip correct={s.correct || 0} total={s.total} />
                  </Link>
                </li>
              ))}
              {!finished.length && <li className="py-3 text-sm text-slate-500">Nenhum simulado concluído ainda.</li>}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: "ok" | "bad" | "warn" }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={clsx("mt-1 text-2xl font-bold", tone === "ok" ? "text-emerald-600" : tone === "bad" ? "text-rose-600" : tone === "warn" ? "text-amber-600" : "text-slate-900")}>{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function QuickStart({ href, icon: Icon, title, desc, primary }: { href: string; icon: typeof ClipboardList; title: string; desc: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={clsx(
        "flex flex-col gap-1 rounded-2xl border p-4 transition active:scale-[.98]",
        primary ? "border-brand-600 bg-brand-600 text-white shadow-lg shadow-brand-600/20 hover:bg-brand-700" : "border-slate-200 bg-white hover:border-slate-300",
      )}
    >
      <Icon className={clsx("h-5 w-5", primary ? "text-white" : "text-brand-600")} />
      <span className="mt-1 text-sm font-semibold">{title}</span>
      <span className={clsx("text-xs", primary ? "text-brand-100" : "text-slate-500")}>{desc}</span>
    </Link>
  );
}
