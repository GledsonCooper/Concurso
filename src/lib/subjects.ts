import type { Subject } from "./types";

export const SUBJECTS: { id: Subject; label: string; short: string; examCount: number; color: string }[] = [
  { id: "portugues", label: "Língua Portuguesa", short: "Português", examCount: 5, color: "#2563eb" },
  { id: "raciocinio", label: "Raciocínio Lógico", short: "Raciocínio", examCount: 5, color: "#7c3aed" },
  { id: "informatica", label: "Noções de Informática", short: "Informática", examCount: 5, color: "#0891b2" },
  { id: "legislacao", label: "Legislação", short: "Legislação", examCount: 5, color: "#d97706" },
  { id: "especificos", label: "Conhecimentos Específicos", short: "Específicos", examCount: 20, color: "#059669" },
];

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s])) as Record<
  Subject,
  (typeof SUBJECTS)[number]
>;

/** Regras da prova (Edital 4/2026 – FAFIPA) */
export const EXAM = {
  total: 40,
  pointsPerQuestion: 2.5,
  passScore: 60,
  durationSec: 4 * 60 * 60,
  date: "2026-12-13",
};
