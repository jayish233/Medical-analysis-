/**
 * npm run db:seed -- you@example.com
 * Creates the user if needed (sign in later with that email) and adds the Rajesh demo profile.
 */
import { existsSync } from "node:fs";

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");

  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !email.includes("@")) throw new Error("Usage: npm run db:seed -- you@example.com");

  // Imported after the env is loaded: the db client reads DATABASE_URL at import time.
  const { eq } = await import("drizzle-orm");
  const { db } = await import("@/lib/db");
  const { users } = await import("@/lib/db/schema");
  const { seedDemoProfile } = await import("@/lib/demo");

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  const userId =
    existing?.id ?? (await db.insert(users).values({ email, name: email.split("@")[0] }).returning({ id: users.id }))[0].id;

  const profileId = await seedDemoProfile(userId);
  console.log(`Seeded demo profile ${profileId} for ${email}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
