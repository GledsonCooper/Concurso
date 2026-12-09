export const BRAND = {
  name: "Garimpo",
  tagline: "Os imóveis mais baratos do Brasil, garimpados a cada 3 dias.",
  short: "Radar de imóveis abaixo do mercado para investidores",
};

/** O site só funciona com o Supabase configurado: todos os imóveis vêm das coletas reais. */
export const SUPABASE_READY = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Liga o paywall quando a assinatura for lançada. No MVP, todo usuário logado tem acesso total. */
export const PAYWALL_ENABLED = process.env.NEXT_PUBLIC_PAYWALL === "true";
export const FREE_PREVIEW_LIMIT = 6;

export const GOOGLE_AUTH = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";

export const SCRAPE_INTERVAL_DAYS = 3;

export const PLANS = [
  {
    id: "free",
    name: "Explorador",
    price: 0,
    period: "",
    blurb: "Para conhecer o garimpo.",
    features: ["6 oportunidades por semana", "Filtros básicos", "Score Garimpo"],
  },
  {
    id: "pro",
    name: "Investidor",
    price: 79,
    period: "/mês",
    blurb: "Tudo o que você precisa para comprar bem.",
    highlight: true,
    features: [
      "Todos os imóveis, em todo o Brasil",
      "Alertas por e-mail dos seus radares",
      "Carteira de negociação com anotações",
      "Calculadora de lucro e aluguel",
      "Histórico de preço e quedas",
    ],
  },
  {
    id: "founder",
    name: "Fundador",
    price: 39,
    period: "/mês, para sempre",
    blurb: "Preço travado para os primeiros 100 investidores.",
    features: ["Tudo do plano Investidor", "Preço vitalício", "Acesso antecipado a novidades", "Canal direto com o fundador"],
  },
] as const;
