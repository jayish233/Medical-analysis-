import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/lib/db";
import { accounts, sessions, users, verificationTokens } from "@/lib/db/schema";

// Google reads AUTH_GOOGLE_ID/SECRET, Resend reads AUTH_RESEND_KEY, Auth.js reads AUTH_SECRET.
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: "database" },
  providers: [Google, Resend({ from: process.env.AUTH_EMAIL_FROM })],
  pages: { signIn: "/sign-in", verifyRequest: "/verify-request" },
});
