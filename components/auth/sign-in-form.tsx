"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInWithEmail, signInWithGoogle } from "@/lib/auth-actions";
import { signInEmailSchema } from "@/lib/contracts/schemas";

export function SignInForm() {
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function continueWithGoogle() {
    setNotice(null);
    await signInWithGoogle();
  }

  async function onEmail(formData: FormData) {
    const parsed = signInEmailSchema.safeParse({ email: formData.get("email") });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email");
      return;
    }
    setError(null);
    await signInWithEmail(parsed.data.email);
  }

  return (
    <div className="w-full max-w-[400px] rounded-lg border border-line bg-surface p-8 shadow-float">
      <h1 className="text-2xl font-semibold">Welcome</h1>
      <p className="mt-1.5 mb-6 text-[15px] text-ink-muted">
        Sign in to create and manage emergency cards for you and your family.
      </p>
      <Button variant="secondary" className="w-full bg-surface" onClick={continueWithGoogle}>
        <GoogleMark />
        Continue with Google
      </Button>
      <div className="my-5 flex items-center gap-3 text-xs tracking-wide text-ink-muted">
        <span className="h-px flex-1 bg-line" />
        OR
        <span className="h-px flex-1 bg-line" />
      </div>
      <form action={onEmail}>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" placeholder="you@example.com" className="mt-1.5 rounded-md" required />
        {error ? <p className="mt-2 text-sm text-warning">{error}</p> : null}
        <Button type="submit" className="mt-3 w-full">
          Email me a sign-in link
        </Button>
      </form>
      <p className="mt-5 text-center text-[13px] leading-normal text-ink-muted">
        No passwords. We&apos;ll send a one-time link to your inbox.
      </p>
      {notice ? <p className="mt-3 text-center text-[13px] text-ink-muted">{notice}</p> : null}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-7.9z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}
