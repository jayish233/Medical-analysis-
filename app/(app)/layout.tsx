import { Suspense } from "react";
import { AppHeader } from "@/components/chrome/app-header";
import { getSession } from "@/lib/session";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-paper text-ink">
      <Suspense fallback={<AppHeader initials="" />}>
        <SessionHeader />
      </Suspense>
      {children}
    </div>
  );
}

/** Reads the session cookie, so it must sit behind Suspense (cacheComponents). */
async function SessionHeader() {
  const session = await getSession();
  return <AppHeader initials={session.name.slice(0, 2).toUpperCase()} />;
}
