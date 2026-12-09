import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <LogoMark className="mx-auto h-14 w-14 text-ink-900" />
        <h1 className="display mt-6 text-4xl font-semibold">Esse imóvel já foi garimpado</h1>
        <p className="mt-2 text-ink-500">Provavelmente foi vendido ou saiu do ar. Mas tem muitos outros esperando.</p>
        <Link href="/imoveis" className="btn-primary mt-6">Ver oportunidades</Link>
      </div>
    </div>
  );
}
