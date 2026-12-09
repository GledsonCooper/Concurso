import type { PropertyType, SaleMode, Stage } from "./types";

export const PROPERTY_TYPES: Record<PropertyType, string> = {
  apartamento: "Apartamento",
  casa: "Casa",
  terreno: "Terreno",
  comercial: "Comercial",
  rural: "Rural",
  outro: "Outro",
};

export const SALE_MODES: Record<SaleMode, { label: string; hint: string }> = {
  venda_direta: { label: "Compra direta", hint: "Proposta direta, sem disputa: o primeiro a fechar leva." },
  venda_online: { label: "Venda online", hint: "Disputa online por tempo determinado: vence o maior lance." },
  leilao: { label: "Leilão", hint: "Leilão com data marcada e lance mínimo." },
  licitacao: { label: "Licitação", hint: "Propostas fechadas em data definida no edital." },
  outro: { label: "Outra modalidade", hint: "" },
};

export const STAGES: Record<Stage, { label: string; color: string }> = {
  radar: { label: "No radar", color: "bg-slate-400" },
  analise: { label: "Em análise", color: "bg-sky-500" },
  visita: { label: "Visitar", color: "bg-violet-500" },
  proposta: { label: "Proposta / lance", color: "bg-amber-500" },
  arrematado: { label: "Comprado", color: "bg-emerald-500" },
  descartado: { label: "Descartado", color: "bg-rose-400" },
};

export const UFS: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal",
  ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais",
  PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

export function scoreLabel(score: number): { label: string; tone: string } {
  if (score >= 80) return { label: "Imperdível", tone: "bg-emerald-600 text-white" };
  if (score >= 65) return { label: "Excelente", tone: "bg-emerald-100 text-emerald-800" };
  if (score >= 50) return { label: "Boa", tone: "bg-amber-100 text-amber-800" };
  return { label: "Regular", tone: "bg-slate-100 text-slate-600" };
}
