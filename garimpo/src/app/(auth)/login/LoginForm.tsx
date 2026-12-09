"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "../actions";
import { FormMessage } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="password">Senha</label>
          <Link href="/recuperar" className="text-xs text-ink-500 hover:text-ink-900">Esqueci a senha</Link>
        </div>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton>Entrar</SubmitButton>
    </form>
  );
}
