"use client";
import { useOptimistic, useTransition } from "react";
import { Heart } from "lucide-react";
import clsx from "clsx";
import { toggleFavorite } from "@/app/actions";

export function FavoriteButton({ listingId, initial, compact = false }: { listingId: string; initial: boolean; compact?: boolean }) {
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(initial);
  const click = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    start(async () => {
      setOn(!on);
      await toggleFavorite(listingId, !on);
    });
  };
  if (compact)
    return (
      <button onClick={click} aria-label={on ? "Remover da carteira" : "Salvar na carteira"} className={clsx("grid h-9 w-9 place-items-center rounded-full shadow-sm backdrop-blur transition active:scale-90", on ? "bg-rose-500 text-white" : "bg-white/90 text-ink-700 hover:bg-white")}>
        <Heart className={clsx("h-4 w-4", on && "fill-current")} />
      </button>
    );
  return (
    <button onClick={click} className={clsx(on ? "btn border border-rose-200 bg-rose-50 text-rose-600" : "btn-secondary")}>
      <Heart className={clsx("h-4 w-4", on && "fill-current")} />
      {on ? "Na sua carteira" : "Salvar na carteira"}
    </button>
  );
}
