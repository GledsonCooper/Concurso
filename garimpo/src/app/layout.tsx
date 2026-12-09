import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { BRAND, SUPABASE_READY } from "@/lib/config";
import { SetupNotice } from "@/components/SetupNotice";

export const metadata: Metadata = {
  title: { default: `${BRAND.name} · ${BRAND.short}`, template: `%s · ${BRAND.name}` },
  description: BRAND.tagline,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1220" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh font-sans">{SUPABASE_READY ? children : <SetupNotice />}</body>
    </html>
  );
}
