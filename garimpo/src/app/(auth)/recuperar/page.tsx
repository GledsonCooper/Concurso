"use client";
import Link from "next/link";
import { useActionState } from "react";
import { resetPassword } from "../actions";
import { AuthShell, FormMessage } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";

export default function RecoverPage() {
  const [state, action] = useActionState(resetPassword, undefined);
  return (
    <AuthShell title="Recuperar senha" subtitle="Enviaremos um link para você criar uma nova senha." footer={<Link href="/login" className="font-semibold text-ink-900 hover:underline">Voltar ao login</Link>}>
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" required />
        </div>
        <FormMessage state={state} />
        <SubmitButton>Enviar link</SubmitButton>
      </form>
    </AuthShell>
  );
}
