"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signUp } from "../actions";
import { AuthCard, FormMessage } from "@/components/AuthCard";
import { SubmitButton } from "@/components/SubmitButton";

export default function SignUpPage() {
  const [state, action] = useActionState(signUp, undefined);
  return (
    <AuthCard title="Criar conta" subtitle="Seu progresso fica salvo e só você vê">
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Nome</label>
          <input className="input" id="name" name="name" autoComplete="name" required />
        </div>
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="password">Senha</label>
            <input className="input" id="password" name="password" type="password" minLength={6} autoComplete="new-password" required />
          </div>
          <div>
            <label className="label" htmlFor="confirm">Confirmar senha</label>
            <input className="input" id="confirm" name="confirm" type="password" minLength={6} autoComplete="new-password" required />
          </div>
        </div>
        <FormMessage state={state} />
        <SubmitButton>Criar conta</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Já tem conta? <Link href="/login" className="font-semibold text-brand-600 hover:underline">Entrar</Link>
      </p>
    </AuthCard>
  );
}
