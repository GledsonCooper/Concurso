"use client";
import { useState, useTransition } from "react";
import { Loader2, Play } from "lucide-react";
import { adminRunScrapeAction } from "@/app/actions";

export function RunScrapeButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button className="btn-gold" disabled={pending} onClick={() => start(async () => setMsg(await adminRunScrapeAction()))}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Rodar coleta agora
      </button>
      {msg && <p className={`max-w-xs text-right text-xs ${msg.ok ? "text-emerald-700" : "text-ink-500"}`}>{msg.message}</p>}
    </div>
  );
}
