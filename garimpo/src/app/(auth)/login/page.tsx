import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const { next, erro } = await searchParams;
  return (
    <AuthShell title="Bem-vindo de volta" subtitle="Entre para ver as oportunidades garimpadas hoje." next={next} footer={<>Ainda não tem conta? <Link href="/cadastro" className="font-semibold text-ink-900 hover:underline">Criar conta grátis</Link></>}>
      {erro && <p className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{erro === "link" ? "Link inválido ou expirado. Tente de novo." : "Não foi possível entrar com o Google."}</p>}
      <LoginForm next={next} />
    </AuthShell>
  );
}
