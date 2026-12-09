"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { IS_DEMO } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; success?: string } | undefined;

async function origin() {
  const h = await headers();
  return process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

const safeNext = (n: FormDataEntryValue | null) => {
  const s = String(n ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/imoveis";
};

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  if (IS_DEMO) redirect("/imoveis");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: String(formData.get("email")), password: String(formData.get("password")) });
  if (error) return { error: error.message.includes("Invalid") ? "E-mail ou senha incorretos." : error.message.includes("confirm") ? "Confirme seu e-mail antes de entrar (veja sua caixa de entrada)." : error.message };
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  if (IS_DEMO) redirect("/imoveis");
  const password = String(formData.get("password"));
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password,
    options: { data: { full_name: String(formData.get("name") ?? "") }, emailRedirectTo: `${await origin()}/auth/callback?next=/imoveis` },
  });
  if (error) return { error: error.message.includes("registered") ? "Este e-mail já tem conta. Faça login." : error.message };
  if (data.session) redirect("/imoveis");
  return { success: "Conta criada! Enviamos um link de confirmação para o seu e-mail." };
}

export async function signInWithGoogle(formData: FormData) {
  if (IS_DEMO) redirect("/imoveis");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(safeNext(formData.get("next")))}` },
  });
  if (error || !data.url) redirect("/login?erro=google");
  redirect(data.url);
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  if (IS_DEMO) return { success: "Modo demonstração: nenhum e-mail enviado." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(String(formData.get("email")), { redirectTo: `${await origin()}/auth/callback?next=/auth/nova-senha` });
  return { success: "Se houver uma conta com esse e-mail, você receberá um link para criar uma nova senha." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password"));
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  if (password !== String(formData.get("confirm"))) return { error: "As senhas não conferem." };
  if (IS_DEMO) redirect("/imoveis");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/imoveis");
}

export async function signOut() {
  if (!IS_DEMO) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
