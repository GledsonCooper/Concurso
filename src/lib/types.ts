export type Subject = "portugues" | "raciocinio" | "informatica" | "legislacao" | "especificos";

export interface Explanation {
  /** Por que a alternativa correta está certa */
  correct: string;
  /** Por que cada alternativa incorreta está errada (chave = letra) */
  wrong: Record<string, string>;
}

export interface Question {
  id: string;
  source: "fafipa" | "apostila";
  subject: Subject;
  topic: string;
  origin: string;
  type: "ME" | "CE";
  stem: string[];
  options: Record<string, string>;
  answer: string;
  explanation: Explanation;
  /** Observação de revisão (ex.: gabarito oficial discutível) */
  note?: string;
}

/** Questão enviada ao navegador durante um simulado em modo prova (sem gabarito) */
export type PublicQuestion = Omit<Question, "answer" | "explanation" | "note"> & {
  answer?: string;
  explanation?: Explanation;
  note?: string;
};

export interface Topic {
  code: string;
  subject: Subject;
  title: string;
  page: number;
}

export type Mode = "completo" | "materia" | "aleatorio" | "erradas";

export interface SessionRow {
  id: string;
  user_id: string;
  mode: Mode;
  title: string;
  filters: Record<string, unknown>;
  question_ids: string[];
  exam_mode: boolean;
  time_limit_sec: number | null;
  current_index: number;
  started_at: string;
  finished_at: string | null;
  total: number;
  correct: number | null;
  score: number | null;
}

export interface AnswerRow {
  session_id: string;
  question_id: string;
  subject: Subject;
  topic: string | null;
  chosen: string;
  is_correct: boolean;
  time_ms: number | null;
  answered_at: string;
}
