import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getQuestion, getTopic, toPublic } from "@/lib/questions";
import type { SessionRow } from "@/lib/types";
import { Runner } from "./Runner";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: session } = await supabase.from("quiz_sessions").select("*").eq("id", id).single<SessionRow>();
  if (!session) notFound();
  if (session.finished_at) redirect(`/simulado/${id}/resultado`);

  const { data: answers } = await supabase
    .from("answers")
    .select("question_id, chosen, is_correct")
    .eq("session_id", id);

  const questions = session.question_ids
    .map((qid) => getQuestion(qid))
    .filter((q) => !!q)
    .map((q) => ({
      ...toPublic(q!, !session.exam_mode),
      topicTitle: getTopic(q!.topic)?.title ?? "",
      topicPage: getTopic(q!.topic)?.page ?? null,
    }));

  const initialAnswers = Object.fromEntries((answers || []).map((a) => [a.question_id, a.chosen as string]));

  return (
    <Runner
      session={{
        id: session.id,
        title: session.title,
        examMode: session.exam_mode,
        timeLimitSec: session.time_limit_sec,
        startedAt: session.started_at,
        currentIndex: session.current_index,
      }}
      questions={questions}
      initialAnswers={initialAnswers}
    />
  );
}
