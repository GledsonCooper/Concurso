import { EXAM, SUBJECTS, SUBJECT_MAP } from "./subjects";
import type { Subject, Topic } from "./types";

export interface AnswerLike {
  question_id: string;
  subject: Subject;
  topic: string | null;
  is_correct: boolean;
  time_ms?: number | null;
}

export interface Bucket {
  total: number;
  correct: number;
  pct: number;
}

export interface SubjectStat extends Bucket {
  subject: Subject;
  label: string;
  color: string;
}

export interface TopicStat extends Bucket {
  code: string;
  subject: Subject;
  title: string;
  page?: number;
}

export interface Recommendation {
  level: "alta" | "media" | "ok";
  title: string;
  text: string;
  topic?: string;
}

const pct = (c: number, t: number) => (t ? Math.round((c / t) * 1000) / 10 : 0);

export function bySubject(answers: AnswerLike[]): SubjectStat[] {
  return SUBJECTS.map((s) => {
    const list = answers.filter((a) => a.subject === s.id);
    const correct = list.filter((a) => a.is_correct).length;
    return { subject: s.id, label: s.short, color: s.color, total: list.length, correct, pct: pct(correct, list.length) };
  });
}

export function byTopic(answers: AnswerLike[], topics: Map<string, Topic>): TopicStat[] {
  const m = new Map<string, { total: number; correct: number; subject: Subject }>();
  for (const a of answers) {
    const key = a.topic || "?";
    const b = m.get(key) || { total: 0, correct: 0, subject: a.subject };
    b.total++;
    if (a.is_correct) b.correct++;
    m.set(key, b);
  }
  return [...m.entries()].map(([code, b]) => {
    const t = topics.get(code);
    return {
      code,
      subject: b.subject,
      title: t?.title || "Outros tópicos",
      page: t?.page,
      total: b.total,
      correct: b.correct,
      pct: pct(b.correct, b.total),
    };
  });
}

/** Tópicos mais fracos, ponderados pelo peso da matéria na prova */
export function weakTopics(stats: TopicStat[], minAnswers = 2, limit = 5) {
  return stats
    .filter((t) => t.total >= minAnswers && t.pct < 75)
    .map((t) => ({ ...t, priority: (t.total - t.correct) * (SUBJECT_MAP[t.subject].examCount / 5) * (1 - t.pct / 100) }))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, limit);
}

/** Recomendações personalizadas ao fim de um simulado */
export function recommendations(opts: {
  session: AnswerLike[];
  total: number;
  history?: AnswerLike[];
  topics: Map<string, Topic>;
  isFullExam: boolean;
}): Recommendation[] {
  const { session, total, history = [], topics, isFullExam } = opts;
  const recs: Recommendation[] = [];
  const answered = session.length;
  const correct = session.filter((a) => a.is_correct).length;
  const overall = pct(correct, total);

  if (isFullExam) {
    const score = correct * EXAM.pointsPerQuestion;
    if (score >= EXAM.passScore) {
      recs.push({
        level: "ok",
        title: `Você passaria: ${score.toFixed(1)} pontos`,
        text: `A nota mínima é ${EXAM.passScore}. Para subir na classificação, ataque os tópicos abaixo, que concentram seus erros.`,
      });
    } else {
      const missing = Math.ceil((EXAM.passScore - score) / EXAM.pointsPerQuestion);
      recs.push({
        level: "alta",
        title: `${score.toFixed(1)} pontos: faltam ${missing} acerto${missing > 1 ? "s" : ""} para os 60`,
        text: "Conhecimentos Específicos vale metade da prova (20 questões). Cada acerto a mais ali pesa tanto quanto em qualquer outra matéria, e há 4 vezes mais questões.",
      });
    }
  }

  if (answered < total) {
    recs.push({
      level: "media",
      title: `${total - answered} questão(ões) sem resposta`,
      text: "Na FAFIPA, questão em branco vale zero e não há desconto por erro: sempre marque uma alternativa, eliminando as absurdas primeiro.",
    });
  }

  // Matérias
  const subj = bySubject(session).filter((s) => s.total > 0);
  const hist = bySubject(history);
  for (const s of subj.sort((a, b) => a.pct - b.pct)) {
    const h = hist.find((x) => x.subject === s.subject);
    const trend =
      h && h.total >= 5
        ? s.pct > h.pct + 5
          ? ` Acima da sua média histórica (${h.pct}%).`
          : s.pct < h.pct - 5
            ? ` Abaixo da sua média histórica (${h.pct}%).`
            : ` Em linha com sua média (${h.pct}%).`
        : "";
    if (s.pct < 60) {
      recs.push({
        level: "alta",
        title: `${SUBJECT_MAP[s.subject].label}: ${s.pct}% de acerto`,
        text: `Prioridade de estudo. Na prova são ${SUBJECT_MAP[s.subject].examCount} questões dessa matéria.${trend}`,
      });
    } else if (s.pct < 80) {
      recs.push({
        level: "media",
        title: `${SUBJECT_MAP[s.subject].label}: ${s.pct}% de acerto`,
        text: `Bom caminho, mas ainda dá para ganhar pontos revisando os tópicos que você errou.${trend}`,
      });
    }
  }

  // Tópicos
  const weak = weakTopics(byTopic(session, topics), 1, 4);
  for (const t of weak) {
    recs.push({
      level: t.pct < 50 ? "alta" : "media",
      title: `Reforce: ${t.title}`,
      text: `Você acertou ${t.correct} de ${t.total}.${t.page ? ` A teoria está na apostila, página ${t.page} do PDF.` : ""} Releia o resumo e refaça as questões desse tópico.`,
      topic: t.code,
    });
  }

  // Tempo
  const times = session.map((a) => a.time_ms || 0).filter((t) => t > 0);
  if (times.length >= 5) {
    const avg = times.reduce((a, b) => a + b, 0) / times.length / 1000;
    const budget = EXAM.durationSec / EXAM.total;
    if (avg > budget * 0.8) {
      recs.push({
        level: "media",
        title: `Ritmo: ${Math.round(avg)}s por questão`,
        text: `Na prova você tem cerca de ${Math.round(budget / 60)} min por questão, já contando o preenchimento do cartão. Treine deixar as mais longas para o fim.`,
      });
    }
  }

  if (!recs.some((r) => r.level !== "ok") && overall >= 80) {
    recs.push({
      level: "ok",
      title: "Excelente desempenho",
      text: "Mantenha o ritmo com simulados completos e use 'Refazer erradas' para fixar os poucos pontos que restam.",
    });
  }
  return recs;
}
