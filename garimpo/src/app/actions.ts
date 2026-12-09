"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createSavedSearch,
  deleteSavedSearch,
  registerInterest,
  removeFavorite,
  requireAdmin,
  requireViewer,
  saveFavorite,
  setListingFlags,
  trackEvent,
  updateSavedSearch,
} from "@/lib/data";
import { describeFilters, parseFilters } from "@/lib/filters";
import { STAGES } from "@/lib/property";
import type { Stage } from "@/lib/types";

export async function toggleFavorite(listingId: string, on: boolean) {
  const v = await requireViewer();
  if (on) {
    await saveFavorite(v.id, listingId, {});
    await trackEvent(v.id, "favorite", listingId);
  } else await removeFavorite(v.id, listingId);
  revalidatePath("/carteira");
}

export async function updateFavoriteAction(listingId: string, patch: { stage?: Stage; notes?: string | null; target_bid?: number | null }) {
  const v = await requireViewer();
  if (patch.stage && !(patch.stage in STAGES)) return;
  await saveFavorite(v.id, listingId, patch);
  revalidatePath("/carteira");
}

export async function saveSearchAction(filters: Record<string, string>) {
  const v = await requireViewer();
  const name = describeFilters(parseFilters(new URLSearchParams(filters)));
  await createSavedSearch(v.id, name, filters);
  await trackEvent(v.id, "save_search", null, filters);
  revalidatePath("/radar");
  return { name };
}

export async function toggleAlertAction(id: string, on: boolean) {
  await requireViewer();
  await updateSavedSearch(id, { alert_email: on });
  revalidatePath("/radar");
}

export async function deleteSearchAction(id: string) {
  await requireViewer();
  await deleteSavedSearch(id);
  revalidatePath("/radar");
}

export async function interestAction(formData: FormData) {
  const v = await requireViewer();
  const plan = String(formData.get("plan") ?? "founder");
  await registerInterest(v, plan);
  redirect(`/planos?ok=${plan}`);
}

export async function trackAction(type: string, listingId?: string) {
  const v = await requireViewer();
  await trackEvent(v.id, type, listingId ?? null);
}

export async function adminFlagsAction(id: string, patch: { status?: "active" | "hidden"; featured?: boolean }) {
  await requireAdmin();
  await setListingFlags(id, patch);
  revalidatePath("/admin/imoveis");
}

/** Dispara o workflow de coleta no GitHub Actions (precisa de GITHUB_DISPATCH_TOKEN e GITHUB_REPO). */
export async function adminRunScrapeAction(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo)
    return { ok: false, message: "Configure GITHUB_DISPATCH_TOKEN e GITHUB_REPO na Vercel, ou rode pelo GitHub: Actions → Garimpo · coleta → Run workflow." };
  const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/garimpo-scrape.yml/dispatches`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    body: JSON.stringify({ ref: process.env.GITHUB_REF_NAME ?? "main" }),
  });
  return res.ok ? { ok: true, message: "Coleta iniciada. Leva de 10 a 20 minutos." } : { ok: false, message: `GitHub respondeu ${res.status}.` };
}
