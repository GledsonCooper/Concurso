"use client";
import Link from "next/link";
import { useActionState } from "react";
import { requestReset } from "../actions";
import { AuthCard, FormMessage } from "@/components/AuthCard";
import { SubmitButton } from "@/components/SubmitButton";

export default function ResetPage() {
  const [state, action] = useActionState(requestReset, undefined);
  return (
    <AuthCard title="Recuperar senha" subtitle="Enviaremos um link para você criar uma nova senha">
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" required />
        </div>
        <FormMessage state={state} />
        <SubmitButton>Enviar link</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        <Link href="/login" className="font-semibold text-brand-600 hover:underline">Voltar ao login</Link>
      </p>
    </AuthCard>
  );
}
