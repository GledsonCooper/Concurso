export const dynamic = "force-dynamic";

import { AppHeader } from "@/components/AppHeader";
import { requireViewer } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer();
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <AppHeader viewer={viewer} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
