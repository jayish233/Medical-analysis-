import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/lib/db/schema";

// A missing URL only fails at query time, so `next build` works without env.
export const db = drizzle({ client: neon(process.env.DATABASE_URL ?? ""), schema });

export type Db = typeof db;
