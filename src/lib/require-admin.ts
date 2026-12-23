import "server-only";

import { auth } from "@/lib/auth";

/**
 * Returns the signed-in user if they are an admin, otherwise null.
 *
 * Everyone can call a server action and everyone can sign up, so every admin action must call this.
 * The proxy only protects pages.
 */
export async function requireAdmin() {
  const session = await auth();
  const role = session?.user?.role;
  return role === "admin" || role === "superadmin" ? session!.user : null;
}
