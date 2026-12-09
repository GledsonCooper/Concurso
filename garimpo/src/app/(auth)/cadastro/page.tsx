"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signUp } from "../actions";
import { AuthShell, FormMessage } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";

export default function SignUpPage() {
  const [state, action] = useActionState(signUp, undefined);
  return (
    <AuthShell title="Crie sua conta" subtitle="Grátis durante o beta. Sem cartão de crédito." footer={<>Já tem conta? <Link href="/login" className="font-semibold text-ink-900 hover:underline">Entrar</Link></>}>
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Nome</label>
          <input className="input" id="name" name="name" autoComplete="name" required />
        </div>
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Senha</label>
          <input className="input" id="password" name="password" type="password" minLength={8} autoComplete="new-password" required />
          <p className="mt-1 text-xs text-ink-400">Mínimo de 8 caracteres.</p>
        </div>
        <FormMessage state={state} />
        <SubmitButton>Criar conta e ver imóveis</SubmitButton>
      </form>
    </AuthShell>
  );
}
