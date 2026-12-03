"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { ClipboardList, Layers, RotateCcw, Shuffle } from "lucide-react";
import { createSession } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { Subject } from "@/lib/types";

export interface Counts {
  subjects: { id: Subject; label: string; short: string; examCount: number; color: string; total: number; fafipa: number; wrong: number }[];
  topics: { code: string; subject: Subject; title: string; page: number; total: number; fafipa: number }[];
  totalWrong: number;
}

const MODES = [
  { id: "completo", label: "Simulado completo", desc: "40 questões como na prova, 4 horas", icon: ClipboardList },
  { id: "materia", label: "Por matéria", desc: "Escolha matéria e tópico", icon: Layers },
  { id: "aleatorio", label: "Aleatório", desc: "Mistura de questões", icon: Shuffle },
  { id: "erradas", label: "Refazer erradas", desc: "Só o que você errou", icon: RotateCcw },
] as const;

export function NewSessionForm({ counts, initial }: { counts: Counts; initial: { mode?: string; subject?: string; topic?: string } }) {
  const [mode, setMode] = useState<string>(MODES.some((m) => m.id === initial.mode) ? initial.mode! : "completo");
  const [source, setSource] = useState<"todas" | "fafipa">("todas");
  const [subject, setSubject] = useState<string>(
    initial.subject || counts.topics.find((t) => t.code === initial.topic)?.subject || (initial.mode === "erradas" ? "" : "portugues"),
  );
  const [topic, setTopic] = useState<string>(initial.topic || "");
  const topics = useMemo(() => counts.topics.filter((t) => t.subject === subject), [counts.topics, subject]);
  const n = (t: { total: number; fafipa: number }) => (source === "fafipa" ? t.fafipa : t.total);

  return (
    <form action={createSession} className="mt-6 space-y-6">
      <input type="hidden" name="mode" value={mode} />
      <div className="grid grid-cols-2 gap-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              if (m.id === "erradas") setSubject("");
              if (m.id === "materia") setSubject((v) => v || "portugues");
            }}
            className={clsx(
              "card flex flex-col items-start gap-1 p-4 text-left transition",
              mode === m.id ? "border-brand-500 ring-4 ring-brand-100" : "hover:border-slate-300",
            )}
          >
            <m.icon className={clsx("h-5 w-5", mode === m.id ? "text-brand-600" : "text-slate-400")} />
            <span className="mt-1 font-semibold text-slate-900">{m.label}</span>
            <span className="text-xs text-slate-500">
              {m.id === "erradas" ? `${counts.totalWrong} questões pendentes` : m.desc}
            </span>
          </button>
        ))}
      </div>

      <div className="card space-y-5 p-5">
        <fieldset>
          <legend className="label">Fonte das questões</legend>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {(["todas", "fafipa"] as const).map((s) => (
              <label key={s} className={clsx("cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium", source === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
                <input type="radio" name="source" value={s} checked={source === s} onChange={() => setSource(s)} className="sr-only" />
                {s === "todas" ? "Todas" : "Só FAFIPA"}
              </label>
            ))}
          </div>
        </fieldset>

        {mode === "completo" && (
          <div className="space-y-3 text-sm text-slate-600">
            <p>
              Mesma distribuição da prova: 5 de Português, 5 de Raciocínio Lógico, 5 de Informática, 5 de Legislação e 20 de
              Conhecimentos Específicos. Cada questão vale 2,5 pontos, e a nota mínima é 60.
            </p>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="timer" value="off" className="h-4 w-4 rounded" /> Sem cronômetro de 4 horas
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="study" className="h-4 w-4 rounded" /> Mostrar a explicação a cada questão (modo estudo)
            </label>
            <p className="text-xs text-slate-400">Sem essa opção, as respostas e explicações aparecem no final, como numa prova de verdade.</p>
          </div>
        )}

        {(mode === "materia" || mode === "erradas") && (
          <div>
            <label className="label" htmlFor="subject">Matéria</label>
            <select
              id="subject"
              name="subject"
              className="input"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setTopic("");
              }}
            >
              {mode === "erradas" && <option value="">Todas as matérias</option>}
              {counts.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({mode === "erradas" ? `${s.wrong} erradas` : `${n(s)} questões`})
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "materia" && (
          <div>
            <label className="label" htmlFor="topic">Tópico do edital</label>
            <select id="topic" name="topic" className="input" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">Todos os tópicos</option>
              {topics.map((t) => (
                <option key={t.code} value={t.code} disabled={n(t) === 0}>
                  {t.title} ({n(t)})
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "aleatorio" && (
          <fieldset>
            <legend className="label">Matérias</legend>
            <div className="flex flex-wrap gap-2">
              {counts.subjects.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                  <input type="checkbox" name="subjects" value={s.id} defaultChecked className="h-4 w-4 rounded" />
                  {s.short}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {mode !== "completo" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="count">Quantidade</label>
              <select id="count" name="count" className="input" defaultValue={mode === "erradas" ? "todas" : "20"}>
                {["10", "20", "30", "50"].map((c) => (
                  <option key={c} value={c}>{c} questões</option>
                ))}
                <option value="todas">Todas disponíveis</option>
              </select>
            </div>
            {mode !== "erradas" && (
              <label className="flex items-center gap-2 self-end pb-2.5 text-sm text-slate-600">
                <input type="checkbox" name="onlyNew" className="h-4 w-4 rounded" /> Só questões que nunca respondi
              </label>
            )}
          </div>
        )}
        {mode !== "completo" && (
          <p className="text-xs text-slate-400">Modo estudo: a explicação de cada alternativa aparece assim que você responde.</p>
        )}
      </div>

      <SubmitButton className="btn-primary w-full py-3 text-base">Começar</SubmitButton>
    </form>
  );
}
