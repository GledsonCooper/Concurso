"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { StickyNote, Trash2 } from "lucide-react";
import { toggleFavorite, updateFavoriteAction } from "@/app/actions";
import { money, percent, titleCase } from "@/lib/format";
import { PROPERTY_TYPES, STAGES } from "@/lib/property";
import type { Favorite, Listing, Stage } from "@/lib/types";
import { PropertyArt } from "@/components/PropertyArt";

export function PipelineCard({ fav, listing }: { fav: Favorite; listing: Listing }) {
  const [pending, start] = useTransition();
  const [notes, setNotes] = useState(fav.notes ?? "");
  const [editing, setEditing] = useState(false);
  const removed = listing.status !== "active";
  return (
    <div className={`card overflow-hidden ${pending ? "opacity-60" : ""}`}>
      <Link href={`/imoveis/${listing.code}`} className="flex gap-3 p-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
          <PropertyArt type={listing.property_type} seed={listing.code} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{titleCase(listing.neighborhood) || titleCase(listing.city)}</p>
          <p className="truncate text-xs text-ink-500">
            {PROPERTY_TYPES[listing.property_type]} · {titleCase(listing.city)}/{listing.uf}
          </p>
          <p className="tabular mt-0.5 text-sm font-bold">
            {money(listing.price)} {listing.discount_pct ? <span className="text-xs font-semibold text-emerald-700">−{percent(listing.discount_pct)}</span> : null}
          </p>
        </div>
      </Link>
      {removed && <p className="mx-3 mb-2 rounded-lg bg-rose-50 px-2 py-1 text-xs text-rose-700">Saiu do ar: provavelmente foi vendido.</p>}
      {(editing || notes) && (
        <div className="px-3 pb-2">
          {editing ? (
            <textarea
              autoFocus
              className="input min-h-16 text-xs"
              value={notes}
              placeholder="Ex.: lance máximo, contato do síndico, o que viu na visita…"
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => {
                setEditing(false);
                start(() => updateFavoriteAction(listing.id, { notes: notes || null }));
              }}
            />
          ) : (
            <button onClick={() => setEditing(true)} className="w-full rounded-lg bg-gold-50 px-2 py-1.5 text-left text-xs text-ink-700">
              {notes}
            </button>
          )}
        </div>
      )}
      <div className="flex items-center gap-1 border-t border-ink-50 px-2 py-1.5">
        <select
          className="flex-1 rounded-lg bg-transparent px-1 py-1 text-xs font-medium text-ink-700 outline-none hover:bg-ink-50"
          value={fav.stage}
          onChange={(e) => start(() => updateFavoriteAction(listing.id, { stage: e.target.value as Stage }))}
          aria-label="Etapa"
        >
          {Object.entries(STAGES).map(([k, v]) => (
            <option key={k} value={k}>
              → {v.label}
            </option>
          ))}
        </select>
        <button onClick={() => setEditing(true)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-900" aria-label="Anotar">
          <StickyNote className="h-4 w-4" />
        </button>
        <button onClick={() => start(() => toggleFavorite(listing.id, false))} className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remover">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
