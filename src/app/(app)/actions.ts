"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/fetchAll";
import { QUESTIONS, getQuestion, getTopic, questionsBy, shuffle } from "@/lib/questions";
import { EXAM, SUBJECTS, SUBJECT_MAP } from "@/lib/subjects";
import type { Mode, Question, Subject } from "@/lib/types";

const isSubject = (s: unknown): s is Subject => SUBJECTS.some((x) => x.id === s);

/** Ordena priorizando questões ainda não respondidas pelo usuário */
function pick(pool: Question[], n: number, seen: Set<string>, onlyNew = false) {
  const fresh = shuffle(pool.filter((q) => !seen.has(q.id)));
  const old = onlyNew ? [] : shuffle(pool.filter((q) => seen.has(q.id)));
  return [...fresh, ...old].slice(0, n);
}

export async function createSession(formData: FormData) {
  const { supabase, user } = await requireUser();
  const mode = String(formData.get("mode") || "aleatorio") as Mode;
  const source = formData.get("source") === "fafipa" ? "fafipa" : "todas";
  const onlyNew = formData.get("onlyNew") === "on";
  const countRaw = String(formData.get("count") || "20");
  const count = countRaw === "todas" ? 10_000 : Math.max(1, Math.min(200, Number(countRaw) || 20));

  const { data: seenRows } = await fetchAll<{ question_id: string }>((from, to) =>
    supabase.from("answers").select("question_id").eq("user_id", user.id).order("id").range(from, to),
  );
  const seen = new Set((seenRows || []).map((r) => r.question_id as string));

  let ids: string[] = [];
  let title = "";
  let examMode = false;
  let timeLimit: number | null = null;
  const filters: Record<string, unknown> = { source };

  if (mode === "completo") {
    for (const s of SUBJECTS) {
      ids.push(...pick(questionsBy({ subject: s.id, source }), s.examCount, seen).map((q) => q.id));
    }
    title = source === "fafipa" ? "Simulado completo (só FAFIPA)" : "Simulado completo";
    examMode = formData.get("study") !== "on";
    timeLimit = formData.get("timer") === "off" ? null : EXAM.durationSec;
  } else if (mode === "materia") {
    const subject = formData.get("subject");
    if (!isSubject(subject)) redirect("/novo?erro=materia");
    const topic = String(formData.get("topic") || "") || null;
    const pool = questionsBy({ subject, topic, source });
    ids = pick(pool, count, seen, onlyNew).map((q) => q.id);
    const t = getTopic(topic);
    title = t ? `${SUBJECT_MAP[subject].short}: ${t.title}` : SUBJECT_MAP[subject].label;
    Object.assign(filters, { subject, topic, onlyNew });
  } else if (mode === "aleatorio") {
    const chosen = formData.getAll("subjects").filter(isSubject);
    const subjects = chosen.length ? chosen : SUBJECTS.map((s) => s.id);
    const pool = QUESTIONS.filter((q) => subjects.includes(q.subject) && (source !== "fafipa" || q.source === "fafipa"));
    ids = pick(pool, count, seen, onlyNew).map((q) => q.id);
    title = subjects.length === SUBJECTS.length ? "Questões aleatórias" : `Aleatórias: ${subjects.map((s) => SUBJECT_MAP[s].short).join(", ")}`;
    Object.assign(filters, { subjects, onlyNew });
  } else if (mode === "erradas") {
    const fromSession = String(formData.get("fromSession") || "");
    const subject = formData.get("subject");
    let wrong: string[] = [];
    if (fromSession) {
      const { data } = await supabase
        .from("answers")
        .select("question_id")
        .eq("session_id", fromSession)
        .eq("is_correct", false);
      wrong = (data || []).map((r) => r.question_id as string);
      title = "Refazer erradas do simulado";
    } else {
      const { data } = await fetchAll<{ question_id: string }>((from, to) =>
        supabase.from("latest_answers").select("question_id").eq("is_correct", false).range(from, to),
      );
      wrong = (data || []).map((r) => r.question_id as string);
      title = "Refazer questões erradas";
    }
    let pool = wrong.map(getQuestion).filter((q): q is Question => !!q);
    if (isSubject(subject)) {
      pool = pool.filter((q) => q.subject === subject);
      title += ` • ${SUBJECT_MAP[subject].short}`;
    }
    if (source === "fafipa") pool = pool.filter((q) => q.source === "fafipa");
    ids = shuffle(pool).slice(0, count).map((q) => q.id);
    Object.assign(filters, { fromSession: fromSession || null, subject: isSubject(subject) ? subject : null });
  }

  if (!ids.length) redirect(`/novo?erro=vazio&mode=${mode}`);

  const { data, error } = await supabase
    .from("quiz_sessions")
    .insert({
      user_id: user.id,
      mode,
      title,
      filters,
      question_ids: ids,
      exam_mode: examMode,
      time_limit_sec: timeLimit,
      total: ids.length,
    })
    .select("id")
    .single();
  if (error || !data) redirect("/novo?erro=banco");
  redirect(`/simulado/${data.id}`);
}

export async function submitAnswer(input: { sessionId: string; questionId: string; chosen: string; timeMs: number; index: number }) {
  const { supabase, user } = await requireUser();
  const q = getQuestion(input.questionId);
  if (!q || !(input.chosen in q.options)) return { ok: false as const, error: "Questão inválida" };

  const { data: session } = await supabase
    .from("quiz_sessions")
    .select("id, exam_mode, finished_at, question_ids")
    .eq("id", input.sessionId)
    .single();
  if (!session || session.finished_at || !(session.question_ids as string[]).includes(q.id)) {
    return { ok: false as const, error: "Simulado encerrado" };
  }

  const row = {
    session_id: input.sessionId,
    user_id: user.id,
    question_id: q.id,
    subject: q.subject,
    topic: q.topic,
    chosen: input.chosen,
    is_correct: input.chosen === q.answer,
    time_ms: Math.max(0, Math.min(input.timeMs, 60 * 60 * 1000)),
    answered_at: new Date().toISOString(),
  };

  if (session.exam_mode) {
    const { error } = await supabase.from("answers").upsert(row, { onConflict: "session_id,question_id" });
    if (error) return { ok: false as const, error: "Não foi possível salvar" };
  } else {
    // modo estudo: a primeira resposta vale (não pode trocar depois de ver a explicação)
    const { error } = await supabase.from("answers").insert(row);
    if (error && error.code !== "23505") return { ok: false as const, error: "Não foi possível salvar" };
  }
  await supabase.from("quiz_sessions").update({ current_index: input.index }).eq("id", input.sessionId);
  return { ok: true as const };
}

export async function saveIndex(sessionId: string, index: number) {
  const { supabase } = await requireUser();
  await supabase.from("quiz_sessions").update({ current_index: index }).eq("id", sessionId);
}

export async function finishSession(sessionId: string) {
  const { supabase } = await requireUser();
  const { data: session } = await supabase.from("quiz_sessions").select("*").eq("id", sessionId).single();
  if (!session) redirect("/");
  if (!session.finished_at) {
    const { data: answers } = await supabase.from("answers").select("is_correct").eq("session_id", sessionId);
    const correct = (answers || []).filter((a) => a.is_correct).length;
    const score =
      session.mode === "completo"
        ? correct * EXAM.pointsPerQuestion
        : Math.round((correct / session.total) * 1000) / 10;
    await supabase
      .from("quiz_sessions")
      .update({ finished_at: new Date().toISOString(), correct, score })
      .eq("id", sessionId);
  }
  revalidatePath("/");
  redirect(`/simulado/${sessionId}/resultado`);
}

export async function deleteSession(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id") || "");
  await supabase.from("quiz_sessions").delete().eq("id", id);
  revalidatePath("/historico");
  revalidatePath("/");
}
