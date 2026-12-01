"use server";

import { signIn, signOut } from "@/lib/auth";
import { signInEmailSchema } from "@/lib/contracts/schemas";

export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/dashboard" });
}

/** Sends a magic link via Resend, then redirects to /verify-request. */
export async function signInWithEmail(email: string) {
  const parsed = signInEmailSchema.parse({ email });
  await signIn("resend", { email: parsed.email, redirectTo: "/dashboard" });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/" });
}
