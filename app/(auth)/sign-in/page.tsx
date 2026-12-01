import Link from "next/link";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center bg-paper px-4 py-12">
      <Link href="/" className="mb-7 font-display text-[32px] text-ink">
        MediBridge
      </Link>
      <SignInForm />
      <p className="mt-6 max-w-[400px] text-center text-[13px] leading-normal text-ink-muted">
        Your documents stay private to your account. Only the emergency card is shared, and only when you choose.
      </p>
    </main>
  );
}
