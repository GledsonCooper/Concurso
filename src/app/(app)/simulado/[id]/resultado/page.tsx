import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import clsx from "clsx";
import { AlertTriangle, CheckCircle2, ChevronDown, Lightbulb, RotateCcw, Target, TrendingUp, XCircle } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/fetchAll";
import { TOPICS, getQuestion, getTopic } from "@/lib/questions";
import { EXAM, SUBJECT_MAP } from "@/lib/subjects";
import { bySubject, byTopic, recommendations, type AnswerLike } from "@/lib/analysis";
import type { AnswerRow, SessionRow } from "@/lib/types";
import { RichText, Inline } from "@/components/RichText";
import { SubmitButton } from "@/components/SubmitButton";
import { ExplanationPanel } from "../Runner";
import { createSession } from "../../../actions";

const topicMap = new Map(TOPICS.map((t) => [t.code, t]));

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  const { data: session } = await supabase.from("quiz_sessions").select("*").eq("id", id).single<SessionRow>();
  if (!session) notFound();
  if (!session.finished_at) redirect(`/simulado/${id}`);

  const [{ data: rows }, { data: hist }] = await Promise.all([
    supabase.from("answers").select("*").eq("session_id", id),
    fetchAll((from, to) =>
      supabase.from("answers").select("question_id, subject, topic, is_correct").eq("user_id", user.id).neq("session_id", id).order("id").range(from, to),
    ),
  ]);
  const answers = (rows || []) as AnswerRow[];
  const answerMap = new Map(answers.map((a) => [a.question_id, a]));
  const questions = session.question_ids.map((qid) => getQuestion(qid)).filter((q) => !!q);

  // questões em branco contam como erro na análise por matéria/tópico
  const full: AnswerLike[] = questions.map((q) => {
    const a = answerMap.get(q!.id);
    return { question_id: q!.id, subject: q!.subject, topic: q!.topic, is_correct: !!a?.is_correct, time_ms: a?.time_ms };
  });
  const correct = answers.filter((a) => a.is_correct).length;
  const wrong = answers.filter((a) => !a.is_correct).length;
  const blank = session.total - answers.length;
  const pct = session.total ? Math.round((correct / session.total) * 1000) / 10 : 0;
  const isFull = session.mode === "completo";
  const score = correct * EXAM.pointsPerQuestion;
  const subjects = bySubject(full).filter((s) => s.total > 0);
  const topics = byTopic(full, topicMap).sort((a, b) => a.pct - b.pct || b.total - a.total);
  const recs = recommendations({
    session: answers.map((a) => ({ ...a })),
    total: session.total,
    history: (hist || []) as AnswerLike[],
    topics: topicMap,
    isFullExam: isFull,
  });
  const totalMs = answers.reduce((s, a) => s + (a.time_ms || 0), 0);
  const mins = Math.round(totalMs / 60000);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm text-slate-500">{new Date(session.started_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
        <h1 className="text-2xl font-bold text-slate-900">{session.title}</h1>
      </div>

      {/* Placar */}
      <section className="card grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="relative mx-auto h-36 w-36">
          <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3.2" />
            <circle
              cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.2" strokeLinecap="round"
              stroke={pct >= 60 ? "#10b981" : pct >= 40 ? "#f59e0b" : "#f43f5e"}
              strokeDasharray={`${pct} 100`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-slate-900">{Math.round(pct)}%</span>
            <span className="text-xs text-slate-500">de acerto</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />} label="Acertos" value={correct} />
          <Stat icon={<XCircle className="h-4 w-4 text-rose-500" />} label="Erros" value={wrong} />
          <Stat icon={<Target className="h-4 w-4 text-slate-400" />} label="Em branco" value={blank} />
          {isFull ? (
            <Stat
              icon={<TrendingUp className="h-4 w-4 text-brand-500" />}
              label="Nota (mín. 60)"
              value={score.toFixed(1)}
              highlight={score >= EXAM.passScore ? "ok" : "bad"}
            />
          ) : (
            <Stat icon={<TrendingUp className="h-4 w-4 text-brand-500" />} label="Tempo total" value={`${mins} min`} />
          )}
        </div>
      </section>

      {/* Recomendações */}
      <section className="card p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Lightbulb className="h-5 w-5 text-amber-500" /> Análise e recomendações
        </h2>
        <ul className="mt-4 space-y-3">
          {recs.map((r, i) => (
            <li
              key={i}
              className={clsx(
                "rounded-xl border-l-4 p-4",
                r.level === "alta" && "border-rose-400 bg-rose-50/60",
                r.level === "media" && "border-amber-400 bg-amber-50/60",
                r.level === "ok" && "border-emerald-400 bg-emerald-50/60",
              )}
            >
              <p className="font-semibold text-slate-900">{r.title}</p>
              <p className="mt-1 text-sm text-slate-600">{r.text}</p>
              {r.topic && (
                <form action={createSession} className="mt-2">
                  <input type="hidden" name="mode" value="materia" />
                  <input type="hidden" name="subject" value={getTopic(r.topic)?.subject} />
                  <input type="hidden" name="topic" value={r.topic} />
                  <input type="hidden" name="count" value="10" />
                  <SubmitButton className="btn-secondary px-3 py-1.5 text-xs">Treinar este tópico (10 questões)</SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          {wrong > 0 && (
            <form action={createSession}>
              <input type="hidden" name="mode" value="erradas" />
              <input type="hidden" name="fromSession" value={session.id} />
              <input type="hidden" name="count" value="todas" />
              <SubmitButton className="btn-primary" ><RotateCcw className="h-4 w-4" /> Refazer as {wrong} erradas</SubmitButton>
            </form>
          )}
          <Link href="/novo" className="btn-secondary">Novo simulado</Link>
          <Link href="/" className="btn-ghost">Ir para o painel</Link>
        </div>
      </section>

      {/* Desempenho por matéria e tópico */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-semibold text-slate-900">Por matéria</h2>
          <ul className="mt-4 space-y-4">
            {subjects.map((s) => (
              <li key={s.subject}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-slate-700">{SUBJECT_MAP[s.subject].label}</span>
                  <span className="text-slate-500">{s.correct}/{s.total} • {Math.round(s.pct)}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${s.pct}%`, background: s.color }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-6">
          <h2 className="font-semibold text-slate-900">Por tópico do edital</h2>
          <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1 text-sm">
            {topics.map((t) => (
              <li key={t.code} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                <span className="text-slate-700">{t.title}</span>
                <span className={clsx("chip shrink-0", t.pct >= 70 ? "bg-emerald-100 text-emerald-700" : t.pct >= 50 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700")}>
                  {t.correct}/{t.total}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Revisão */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Revisão das questões</h2>
        <div className="space-y-3">
          {questions.map((q, i) => {
            const a = answerMap.get(q!.id);
            const ok = a?.is_correct;
            const t = getTopic(q!.topic);
            return (
              <details key={q!.id} className="card group overflow-hidden" open={!ok && i < 3}>
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                  <span className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white", ok ? "bg-emerald-500" : a ? "bg-rose-500" : "bg-slate-300")}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">{SUBJECT_MAP[q!.subject].short} • {t?.title}</p>
                    <p className="truncate text-sm text-slate-800">
                      <Inline text={q!.stem[q!.stem.length - 1]?.replace(/\[\[img:[^\]]+\]\]/g, "[figura]") ?? ""} />
                    </p>
                  </div>
                  <span className="hidden text-xs text-slate-500 sm:block">
                    {a ? `Você: ${a.chosen} • Gabarito: ${q!.answer}` : `Em branco • Gabarito: ${q!.answer}`}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                </summary>
                <div className="border-t border-slate-100 p-5">
                  <RichText paragraphs={q!.stem} className="text-[15px]" />
                  <ul className="mt-4 space-y-2">
                    {Object.entries(q!.options).map(([k, v]) => (
                      <li
                        key={k}
                        className={clsx(
                          "flex gap-2.5 rounded-lg border px-3 py-2 text-[15px]",
                          k === q!.answer ? "border-emerald-400 bg-emerald-50" : k === a?.chosen ? "border-rose-300 bg-rose-50" : "border-slate-200",
                        )}
                      >
                        <b className="text-slate-500">{k})</b>
                        <span className="rich"><Inline text={v} /></span>
                      </li>
                    ))}
                  </ul>
                  <ExplanationPanel q={{ ...q!, topicTitle: t?.title, topicPage: t?.page ?? null }} chosen={a?.chosen} />
                </div>
              </details>
            );
          })}
        </div>
      </section>
      {questions.some((q) => q!.note) && (
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <AlertTriangle className="h-4 w-4" /> Questões com ⚠️ têm observação sobre o gabarito oficial.
        </p>
      )}
    </div>
  );
}

function Stat({ icon, label, value, highlight }: { icon: React.ReactNode; label: string; value: React.ReactNode; highlight?: "ok" | "bad" }) {
  return (
    <div className={clsx("rounded-xl border p-3", highlight === "ok" ? "border-emerald-200 bg-emerald-50" : highlight === "bad" ? "border-rose-200 bg-rose-50" : "border-slate-200")}>
      <p className="flex items-center gap-1.5 text-xs text-slate-500">{icon}{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
