"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signInWithGoogle } from "../actions";
import { AuthCard, FormMessage } from "@/components/AuthCard";
import { SubmitButton } from "@/components/SubmitButton";

export default function LoginPage() {
  const [state, action] = useActionState(signIn, undefined);
  const google = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";
  return (
    <AuthCard title="Entrar" subtitle="Continue de onde parou nos seus simulados">
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="password">Senha</label>
            <Link href="/recuperar" className="mb-1.5 text-xs font-medium text-brand-600 hover:underline">Esqueci a senha</Link>
          </div>
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <FormMessage state={state} />
        <SubmitButton>Entrar</SubmitButton>
      </form>
      {google && (
        <form action={signInWithGoogle} className="mt-3">
          <button className="btn-secondary w-full" type="submit">Entrar com Google</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-slate-500">
        Ainda não tem conta? <Link href="/cadastro" className="font-semibold text-brand-600 hover:underline">Criar conta</Link>
      </p>
    </AuthCard>
  );
}
