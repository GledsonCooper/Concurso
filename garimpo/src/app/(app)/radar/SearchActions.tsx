"use client";
import { useTransition } from "react";
import { Bell, BellOff, Trash2 } from "lucide-react";
import { deleteSearchAction, toggleAlertAction } from "@/app/actions";

export function SearchActions({ id, alert }: { id: string; alert: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex gap-1 ${pending ? "opacity-50" : ""}`}>
      <button onClick={() => start(() => toggleAlertAction(id, !alert))} className={alert ? "btn bg-emerald-50 py-1.5 text-emerald-700" : "btn-ghost py-1.5"}>
        {alert ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />} {alert ? "Alerta ligado" : "Alerta desligado"}
      </button>
      <button onClick={() => start(() => deleteSearchAction(id))} className="btn-ghost px-2.5 py-1.5 hover:text-rose-600" aria-label="Excluir radar">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
