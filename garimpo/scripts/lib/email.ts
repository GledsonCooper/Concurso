import { money, percent, titleCase } from "../../src/lib/format";
import { PROPERTY_TYPES } from "../../src/lib/property";
import type { Listing } from "../../src/lib/types";

/** Envia o alerta pelo Resend (https://resend.com). Sem RESEND_API_KEY, só registra no log. */
export async function sendAlertEmail(a: { to: string; name: string | null; searchName: string; listings: Listing[]; total: number }) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ALERT_FROM_EMAIL ?? "Garimpo <alertas@seudominio.com.br>";
  const rows = a.listings
    .map(
      (l) => `<tr><td style="padding:12px 0;border-bottom:1px solid #eee">
        <a href="${site}/imoveis/${l.code}" style="color:#0b1220;font-weight:600;text-decoration:none">${PROPERTY_TYPES[l.property_type]} · ${titleCase(l.neighborhood)} · ${titleCase(l.city)}/${l.uf}</a><br>
        <span style="font-size:18px;font-weight:700">${money(l.price)}</span>
        ${l.discount_pct ? `<span style="color:#059669;font-weight:600"> ${percent(l.discount_pct)} abaixo da avaliação</span>` : ""}
        <span style="color:#b45309"> · Score ${l.score}</span></td></tr>`,
    )
    .join("");
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;color:#0b1220">
    <h2 style="margin:0 0 4px">⛏️ ${a.total} ${a.total === 1 ? "novo imóvel" : "novos imóveis"} no seu radar</h2>
    <p style="color:#64748b;margin:0 0 16px">Radar “${a.searchName}”</p>
    <table width="100%" cellspacing="0">${rows}</table>
    <p style="margin-top:20px"><a href="${site}/radar" style="background:#0b1220;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none">Ver todos no Garimpo</a></p>
    <p style="color:#94a3b8;font-size:12px">Você recebe este e-mail porque ativou alertas neste radar. Desative em ${site}/radar.</p></div>`;

  if (!key) {
    console.log(`  (sem RESEND_API_KEY) alerta para ${a.to}: ${a.total} imóveis em “${a.searchName}”`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: a.to, subject: `${a.total} novas oportunidades: ${a.searchName}`, html }),
  });
  if (!res.ok) console.log(`  falha ao enviar para ${a.to}: ${res.status} ${await res.text()}`);
  return res.ok;
}
