"use client";
import { Trash2 } from "lucide-react";

export function DeleteButton() {
  return (
    <button
      className="btn-ghost p-2 text-slate-400 hover:text-rose-600"
      title="Excluir simulado e suas respostas"
      aria-label="Excluir"
      onClick={(e) => {
        if (!confirm("Excluir este simulado? As respostas dele também saem do seu histórico e das estatísticas.")) e.preventDefault();
      }}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
