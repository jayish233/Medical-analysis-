import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Check your email" };

export default function VerifyRequestPage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center bg-paper px-4 py-12">
      <Link href="/" className="mb-7 font-display text-[32px] text-ink">
        MediBridge
      </Link>
      <div className="w-full max-w-[400px] rounded-lg border border-line bg-surface p-8 text-center">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p className="mt-2 text-[15px] text-ink-muted">
          If email sign-in is connected, a one-time link is on its way. This preview can continue without it.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/dashboard">Continue to your people</Link>
        </Button>
      </div>
    </main>
  );
}
