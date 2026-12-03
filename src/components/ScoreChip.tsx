import clsx from "clsx";

export function ScoreChip({ correct, total }: { correct: number; total: number }) {
  const p = total ? Math.round((correct / total) * 100) : 0;
  return (
    <span className={clsx("chip shrink-0", p >= 60 ? "bg-emerald-100 text-emerald-700" : p >= 40 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700")}>
      {correct}/{total} • {p}%
    </span>
  );
}
