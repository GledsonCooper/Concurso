"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock, Flag, Grid3x3, Loader2, X } from "lucide-react";
import { RichText, Inline } from "@/components/RichText";
import { SUBJECT_MAP } from "@/lib/subjects";
import type { PublicQuestion } from "@/lib/types";
import { finishSession, saveIndex, submitAnswer } from "../../actions";

type Q = PublicQuestion & { topicTitle: string; topicPage: number | null };

interface Props {
  session: { id: string; title: string; examMode: boolean; timeLimitSec: number | null; startedAt: string; currentIndex: number };
  questions: Q[];
  initialAnswers: Record<string, string>;
  /** Modo demonstração: não grava nada no servidor */
  demo?: boolean;
}

function fmt(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h > 0 ? `${h}:` : ""}${String(m).padStart(h > 0 ? 2 : 1, "0")}:${String(r).padStart(2, "0")}`;
}

export function Runner({ session, questions, initialAnswers, demo = false }: Props) {
  const total = questions.length;
  const [index, setIndex] = useState(() => Math.min(session.currentIndex, total - 1));
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [selected, setSelected] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [finishing, startFinish] = useTransition();
  const [now, setNow] = useState(() => Date.now());
  const qStart = useRef(Date.now());

  const q = questions[index];
  const answered = answers[q.id];
  const revealed = !session.examMode && !!answered;
  const answeredCount = Object.keys(answers).length;
  const subject = SUBJECT_MAP[q.subject];

  // cronômetro
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const elapsed = (now - new Date(session.startedAt).getTime()) / 1000;
  const remaining = session.timeLimitSec ? session.timeLimitSec - elapsed : null;

  const finish = useCallback(() => {
    if (demo) return;
    startFinish(async () => {
      await finishSession(session.id);
    });
  }, [session.id, demo]);

  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !finishing) finish();
  }, [remaining, finishing, finish]);

  // troca de questão
  useEffect(() => {
    qStart.current = Date.now();
    setSelected(session.examMode ? (answers[questions[index].id] ?? null) : null);
    setError(null);
    const t = setTimeout(() => !demo && saveIndex(session.id, index), 600);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const go = useCallback((i: number) => setIndex(Math.max(0, Math.min(total - 1, i))), [total]);

  const send = useCallback(
    async (letter: string) => {
      setSaving(true);
      setError(null);
      const prev = answers[q.id];
      setAnswers((a) => ({ ...a, [q.id]: letter }));
      const res = demo
        ? ({ ok: true } as const)
        : await submitAnswer({
        sessionId: session.id,
        questionId: q.id,
        chosen: letter,
        timeMs: Date.now() - qStart.current,
        index,
      });
      setSaving(false);
      if (!res.ok) {
        setError(res.error);
        setAnswers((a) => {
          const n = { ...a };
          if (prev) n[q.id] = prev;
          else delete n[q.id];
          return n;
        });
      }
    },
    [answers, index, q.id, session.id],
  );

  const choose = useCallback(
    (letter: string) => {
      if (revealed) return;
      setSelected(letter);
      if (session.examMode) send(letter);
    },
    [revealed, send, session.examMode],
  );

  // atalhos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toUpperCase();
      if (k in q.options) choose(k);
      else if (e.key === "Enter" && !session.examMode && selected && !revealed) send(selected);
      else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, go, index, q, revealed, selected, send, session.examMode]);

  const status = useMemo(
    () =>
      questions.map((x) => {
        const a = answers[x.id];
        if (!a) return "empty";
        if (session.examMode || !x.answer) return "answered";
        return a === x.answer ? "right" : "wrong";
      }),
    [answers, questions, session.examMode],
  );

  const isLast = index === total - 1;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Cabeçalho */}
      <div className="sticky top-14 z-20 -mx-4 mb-4 border-b border-slate-200 bg-slate-50/95 px-4 pt-2 pb-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-500">{session.title}</p>
            <p className="text-sm font-semibold text-slate-900">
              Questão {index + 1} <span className="font-normal text-slate-400">de {total}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={clsx(
                "chip gap-1 py-1 font-mono text-sm",
                remaining !== null && remaining < 900 ? "bg-rose-100 text-rose-700" : "bg-white text-slate-600 ring-1 ring-slate-200",
              )}
              title={remaining !== null ? "Tempo restante" : "Tempo decorrido"}
            >
              <Clock className="h-3.5 w-3.5" />
              {remaining !== null ? fmt(remaining) : fmt(elapsed)}
            </span>
            <button className="btn-secondary px-2.5 py-1.5" onClick={() => setShowMap(true)} aria-label="Mapa de questões">
              <Grid3x3 className="h-4 w-4" />
              <span className="hidden sm:inline">{answeredCount}/{total}</span>
            </button>
          </div>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${(answeredCount / total) * 100}%` }} />
        </div>
      </div>

      {/* Questão */}
      <article className="card p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="chip text-white" style={{ background: subject.color }}>{subject.short}</span>
          {q.topicTitle && <span className="chip bg-slate-100 text-slate-600">{q.topicTitle}</span>}
          <span className="chip bg-slate-50 text-slate-400 ring-1 ring-slate-200" title={q.origin}>
            {q.source === "fafipa" ? q.origin : "Apostila"}
          </span>
        </div>

        <RichText paragraphs={q.stem} className="text-[15px] text-slate-800" />

        <ul className="mt-6 space-y-2.5">
          {Object.entries(q.options).map(([letter, text]) => {
            const isSel = (revealed ? answered : selected) === letter;
            const isAnswer = revealed && q.answer === letter;
            const isWrongPick = revealed && answered === letter && q.answer !== letter;
            return (
              <li key={letter}>
                <button
                  type="button"
                  disabled={revealed}
                  onClick={() => choose(letter)}
                  className={clsx(
                    "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-[15px] transition",
                    isAnswer && "border-emerald-500 bg-emerald-50",
                    isWrongPick && "border-rose-400 bg-rose-50",
                    !revealed && isSel && "border-brand-500 bg-brand-50 ring-2 ring-brand-100",
                    !revealed && !isSel && "border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                    revealed && !isAnswer && !isWrongPick && "border-slate-200 opacity-70",
                  )}
                >
                  <span
                    className={clsx(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                      isAnswer ? "bg-emerald-500 text-white" : isWrongPick ? "bg-rose-500 text-white" : isSel ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600",
                    )}
                  >
                    {isAnswer ? <Check className="h-4 w-4" /> : isWrongPick ? <X className="h-4 w-4" /> : letter}
                  </span>
                  <span className="rich pt-0.5"><Inline text={text} /></span>
                </button>
              </li>
            );
          })}
        </ul>

        {error && <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

        {!session.examMode && !revealed && (
          <button className="btn-primary mt-5 w-full" disabled={!selected || saving} onClick={() => selected && send(selected)}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Responder
          </button>
        )}

        {revealed && q.explanation && <ExplanationPanel q={q} chosen={answered!} />}
      </article>

      {/* Navegação */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button className="btn-secondary" onClick={() => go(index - 1)} disabled={index === 0}>
          <ChevronLeft className="h-4 w-4" /> Anterior
        </button>
        {isLast ? (
          <button className="btn-primary" onClick={() => setConfirmFinish(true)}>
            <Flag className="h-4 w-4" /> Finalizar
          </button>
        ) : (
          <button className={revealed || session.examMode ? "btn-primary" : "btn-secondary"} onClick={() => go(index + 1)}>
            {revealed || session.examMode ? "Próxima" : "Pular"} <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="mt-3 text-center">
        <button className="text-sm font-medium text-slate-500 hover:text-slate-800" onClick={() => setConfirmFinish(true)}>
          Encerrar e ver resultado
        </button>
      </div>

      {/* Mapa de questões */}
      {showMap && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 sm:items-center" onClick={() => setShowMap(false)}>
          <div className="card w-full max-w-lg rounded-b-none p-5 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Mapa de questões</h2>
              <button className="btn-ghost p-1.5" onClick={() => setShowMap(false)} aria-label="Fechar"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid max-h-[50vh] grid-cols-8 gap-2 overflow-y-auto sm:grid-cols-10">
              {questions.map((x, i) => (
                <button
                  key={x.id}
                  onClick={() => {
                    go(i);
                    setShowMap(false);
                  }}
                  className={clsx(
                    "aspect-square rounded-lg text-sm font-semibold",
                    i === index && "ring-2 ring-brand-500 ring-offset-1",
                    status[i] === "empty" && "bg-slate-100 text-slate-500",
                    status[i] === "answered" && "bg-brand-600 text-white",
                    status[i] === "right" && "bg-emerald-500 text-white",
                    status[i] === "wrong" && "bg-rose-500 text-white",
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-slate-100" /> Em branco</span>
              {session.examMode ? (
                <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-brand-600" /> Respondida</span>
              ) : (
                <>
                  <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-emerald-500" /> Acertou</span>
                  <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-rose-500" /> Errou</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmação de término */}
      {confirmFinish && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4" onClick={() => !finishing && setConfirmFinish(false)}>
          <div className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-900">Finalizar simulado?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Você respondeu {answeredCount} de {total} questões.
              {answeredCount < total && " As questões em branco contam como erro no resultado."}
            </p>
            <div className="mt-5 flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setConfirmFinish(false)} disabled={finishing}>Continuar</button>
              <button className="btn-primary flex-1" onClick={finish} disabled={finishing}>
                {finishing && <Loader2 className="h-4 w-4 animate-spin" />} Finalizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ExplanationPanel({ q, chosen }: { q: Q | (PublicQuestion & { topicTitle?: string; topicPage?: number | null }); chosen?: string }) {
  if (!q.explanation || !q.answer) return null;
  const right = chosen === q.answer;
  const wrongEntries = Object.entries(q.explanation.wrong).filter(([k]) => k !== q.answer);
  return (
    <div className="mt-6 space-y-4">
      {chosen && (
        <div className={clsx("flex items-center gap-2 rounded-xl px-4 py-3 font-semibold", right ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
          {right ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
          {right ? "Resposta correta!" : `Resposta incorreta. O gabarito é a letra ${q.answer}.`}
        </div>
      )}
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
        <h3 className="text-sm font-semibold text-emerald-800">Por que a alternativa {q.answer} está correta</h3>
        <p className="rich mt-1.5 text-[15px] leading-relaxed text-slate-700"><Inline text={q.explanation.correct} /></p>
      </section>
      {wrongEntries.length > 0 && (
        <section className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-800">Por que as outras estão erradas</h3>
          <ul className="mt-2 space-y-2.5">
            {wrongEntries.map(([k, v]) => (
              <li key={k} className={clsx("flex gap-2.5 text-[15px] leading-relaxed", k === chosen ? "text-rose-800" : "text-slate-600")}>
                <span className={clsx("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold", k === chosen ? "bg-rose-500 text-white" : "bg-slate-200 text-slate-600")}>{k}</span>
                <span className="rich"><Inline text={v} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {q.note && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">⚠️ {q.note}</p>}
      {"topicPage" in q && q.topicPage ? (
        <p className="flex items-center gap-1.5 text-sm text-slate-500">
          <BookOpen className="h-4 w-4" /> Teoria: {q.topicTitle}. Apostila, página {q.topicPage} do PDF.
        </p>
      ) : null}
    </div>
  );
}
