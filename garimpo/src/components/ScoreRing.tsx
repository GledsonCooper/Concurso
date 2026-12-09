import clsx from "clsx";

export function ScoreRing({ score, size = 56, className, light = false }: { score: number; size?: number; className?: string; light?: boolean }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? "#059669" : score >= 65 ? "#10b981" : score >= 50 ? "#f59e0b" : "#94a3b8";
  return (
    <div className={clsx(!className?.includes("absolute") && "relative", "grid place-items-center", className)} style={{ width: size, height: size }} title={`Score Garimpo: ${score} de 100`}>
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
        <circle cx="26" cy="26" r={r} fill={light ? "rgba(255,255,255,.92)" : "white"} stroke={light ? "rgba(11,18,32,.08)" : "#e6eaf2"} strokeWidth="4" />
        <circle cx="26" cy="26" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} />
      </svg>
      <span className="relative text-center leading-none">
        <span className="tabular block font-bold text-ink-900" style={{ fontSize: size * 0.3 }}>{score}</span>
      </span>
    </div>
  );
}
