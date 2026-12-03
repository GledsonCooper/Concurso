import Link from "next/link";
import { PlayCircle } from "lucide-react";
import { DeleteButton } from "@/components/DeleteButton";
import { requireUser } from "@/lib/supabase/server";
import type { SessionRow } from "@/lib/types";
import { ScoreChip } from "@/components/ScoreChip";
import { deleteSession } from "../actions";

const MODE_LABEL: Record<string, string> = {
  completo: "Completo",
  materia: "Por matéria",
  aleatorio: "Aleatório",
  erradas: "Refazer erradas",
};

export default async function HistoryPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("quiz_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false })
    .limit(500);
  const sessions = (data || []) as SessionRow[];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900">Histórico</h1>
      <p className="mt-1 text-sm text-slate-500">Todos os seus simulados. Toque em um deles para rever as questões e as explicações.</p>
      <ul className="card mt-6 divide-y divide-slate-100">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center gap-3 p-4">
            <Link href={s.finished_at ? `/simulado/${s.id}/resultado` : `/simulado/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800">{s.title}</p>
                <p className="text-xs text-slate-500">
                  {MODE_LABEL[s.mode]} • {new Date(s.started_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} • {s.total} questões
                  {s.mode === "completo" && s.finished_at ? ` • nota ${Number(s.score).toFixed(1)}` : ""}
                </p>
              </div>
              {s.finished_at ? (
                <ScoreChip correct={s.correct || 0} total={s.total} />
              ) : (
                <span className="chip gap-1 bg-brand-50 text-brand-700"><PlayCircle className="h-3.5 w-3.5" /> Em andamento</span>
              )}
            </Link>
            <form action={deleteSession}>
              <input type="hidden" name="id" value={s.id} />
              <DeleteButton />
            </form>
          </li>
        ))}
        {!sessions.length && (
          <li className="p-6 text-center text-sm text-slate-500">
            Nenhum simulado ainda. <Link href="/novo" className="font-semibold text-brand-600">Comece agora</Link>.
          </li>
        )}
      </ul>
    </div>
  );
}
