import type { SessionUser } from "@/lib/contracts/domain";
import { requireUser } from "@/lib/authz";

/** Signed-in user; redirects to /sign-in when there is no session. */
export async function getSession(): Promise<SessionUser> {
  return requireUser();
}
