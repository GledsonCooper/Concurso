"use client";
import { useTransition } from "react";
import { Eye, EyeOff, Star } from "lucide-react";
import { adminFlagsAction } from "@/app/actions";

export function Flags({ id, hidden, featured }: { id: string; hidden: boolean; featured: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex justify-end gap-1 ${pending ? "opacity-50" : ""}`}>
      <button title={featured ? "Remover destaque" : "Destacar"} onClick={() => start(() => adminFlagsAction(id, { featured: !featured }))} className={`rounded-lg p-1.5 ${featured ? "text-gold-500" : "text-ink-300 hover:text-ink-700"}`}>
        <Star className={`h-4 w-4 ${featured ? "fill-current" : ""}`} />
      </button>
      <button title={hidden ? "Mostrar aos usuários" : "Ocultar dos usuários"} onClick={() => start(() => adminFlagsAction(id, { status: hidden ? "active" : "hidden" }))} className={`rounded-lg p-1.5 ${hidden ? "text-rose-500" : "text-ink-300 hover:text-ink-700"}`}>
        {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
