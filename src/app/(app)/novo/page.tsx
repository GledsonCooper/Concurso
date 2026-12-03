import { requireUser } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/fetchAll";
import { QUESTIONS, TOPICS } from "@/lib/questions";
import { SUBJECTS } from "@/lib/subjects";
import { NewSessionForm, type Counts } from "./NewSessionForm";

const ERRORS: Record<string, string> = {
  vazio: "Nenhuma questão encontrada com esses filtros. Ajuste as opções e tente de novo.",
  materia: "Escolha uma matéria.",
  banco: "Não foi possível criar o simulado. Tente novamente.",
};

export default async function NewPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data: wrongRows } = await fetchAll<{ subject: string }>((from, to) =>
    supabase.from("latest_answers").select("subject").eq("is_correct", false).range(from, to),
  );
  const counts: Counts = {
    subjects: SUBJECTS.map((s) => ({
      ...s,
      total: QUESTIONS.filter((q) => q.subject === s.id).length,
      fafipa: QUESTIONS.filter((q) => q.subject === s.id && q.source === "fafipa").length,
      wrong: (wrongRows || []).filter((r) => r.subject === s.id).length,
    })),
    topics: TOPICS.map((t) => ({
      ...t,
      total: QUESTIONS.filter((q) => q.topic === t.code).length,
      fafipa: QUESTIONS.filter((q) => q.topic === t.code && q.source === "fafipa").length,
    })).filter((t) => t.total > 0),
    totalWrong: (wrongRows || []).length,
  };
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900">Novo simulado</h1>
      <p className="mt-1 text-sm text-slate-500">
        {QUESTIONS.length} questões no banco, {QUESTIONS.filter((q) => q.source === "fafipa").length} delas da FAFIPA, a banca do seu concurso.
      </p>
      {sp.erro && ERRORS[sp.erro] && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{ERRORS[sp.erro]}</p>
      )}
      <NewSessionForm counts={counts} initial={{ mode: sp.mode, subject: sp.subject, topic: sp.topic }} />
    </div>
  );
}
