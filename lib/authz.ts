import "server-only";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { SessionUser } from "@/lib/contracts/domain";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";

export type ProfileRow = typeof profiles.$inferSelect;

/** Session user or null. For route handlers that answer 401 instead of redirecting. */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;
  return { id: user.id, name: user.name ?? user.email ?? "You", email: user.email ?? "" };
}

/** Session user, or redirect to sign-in. Use in pages and Server Actions. */
export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}

const uuid = z.uuid();

/** Non-UUID ids must never reach Postgres (it would throw on the cast). */
export function isUuid(value: string): boolean {
  return uuid.safeParse(value).success;
}

/** The profile if `userId` owns it, else null. */
export async function findOwnedProfile(userId: string, profileId: string): Promise<ProfileRow | null> {
  if (!isUuid(profileId)) return null;
  const [row] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.userId, userId)))
    .limit(1);
  return row ?? null;
}

/** The profile if `userId` owns it; throws otherwise. Use in mutations. */
export async function assertOwnsProfile(userId: string, profileId: string): Promise<ProfileRow> {
  const profile = await findOwnedProfile(userId, profileId);
  if (!profile) throw new Error("Profile not found");
  return profile;
}
