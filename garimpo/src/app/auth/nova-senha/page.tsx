"use client";
import { useActionState } from "react";
import { updatePassword } from "@/app/(auth)/actions";
import { AuthShell, FormMessage } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";

export default function NewPasswordPage() {
  const [state, action] = useActionState(updatePassword, undefined);
  return (
    <AuthShell title="Nova senha">
      <form action={action} className="space-y-4">
        <div>
          <label className="label" htmlFor="password">Nova senha</label>
          <input className="input" id="password" name="password" type="password" minLength={8} required />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Confirme a nova senha</label>
          <input className="input" id="confirm" name="confirm" type="password" minLength={8} required />
        </div>
        <FormMessage state={state} />
        <SubmitButton>Salvar e entrar</SubmitButton>
      </form>
    </AuthShell>
  );
}
