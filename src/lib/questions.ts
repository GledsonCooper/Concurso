import "server-only";
import data from "../../data/questions.json";
import topicsData from "../../data/topics.json";
import type { PublicQuestion, Question, Subject, Topic } from "./types";

export const QUESTIONS = data as unknown as Question[];
export const TOPICS = topicsData as Topic[];

const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
const topicByCode = new Map(TOPICS.map((t) => [t.code, t]));

export function getQuestion(id: string) {
  return byId.get(id);
}

export function getTopic(code: string | null | undefined): Topic | undefined {
  return code ? topicByCode.get(code) : undefined;
}

export function questionsBy(opts: { subject?: Subject | null; topic?: string | null; source?: "fafipa" | "todas" }) {
  return QUESTIONS.filter(
    (q) =>
      (!opts.subject || q.subject === opts.subject) &&
      (!opts.topic || q.topic === opts.topic) &&
      (opts.source !== "fafipa" || q.source === "fafipa"),
  );
}

export function toPublic(q: Question, reveal: boolean): PublicQuestion {
  if (reveal) return q;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { answer, explanation, note, ...rest } = q;
  return rest;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
