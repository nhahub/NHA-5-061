// Who is logged in? These helpers read the session cookie and then load the
// user from the database on EVERY call, so a suspended user is blocked right away.
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { readSession } from "@/lib/session";
import type { Role } from "@/lib/validation";

/** The user fields that are safe to send to the browser (no password hash). */
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  phone: true,
  address: true,
  lat: true,
  lng: true,
  ratingAverage: true,
  ratingCount: true,
  createdAt: true,
  emailVerifiedAt: true,
} as const;

/**
 * The user behind the session cookie, or null. A token whose session version is older than the
 * user's (the password was reset or changed since) is refused: that is how old sessions end.
 */
async function sessionUser() {
  const session = await readSession();
  if (!session) return null;
  const version = await db.user.findUnique({ where: { id: session.userId }, select: { sessionVersion: true } });
  if (!version || version.sessionVersion !== session.sessionVersion) return null;
  return db.user.findUnique({ where: { id: session.userId }, select: publicUserSelect });
}

/**
 * For API routes. Returns the logged-in user, or throws:
 *  401 if not logged in (or the user no longer exists),
 *  403 if suspended, or if `roles` are given and the user's role is not one of them.
 *
 * Usage: const user = await requireUser();            // any logged-in user
 *        const user = await requireUser("admin");     // admins only
 */
export async function requireUser(...roles: Role[]) {
  const user = await sessionUser();
  if (!user) throw new ApiError(401, "loginRequired");
  if (user.status === "suspended") throw new ApiError(403, "suspended");
  if (roles.length > 0 && !roles.includes(user.role)) {
    throw new ApiError(403, "forbidden");
  }
  return user;
}

/** For pages/components: the logged-in active user, or null. Never throws for auth reasons. */
export async function getCurrentUser() {
  const user = await sessionUser();
  return user && user.status === "active" ? user : null;
}

/**
 * For actions that need a confirmed email (post a donation, reserve, rate).
 * Same checks as requireUser, then 403 "emailNotVerified" if the email isn't verified yet.
 */
export async function requireVerifiedUser(...roles: Role[]) {
  const user = await requireUser(...roles);
  if (!user.emailVerifiedAt) throw new ApiError(403, "emailNotVerified");
  return user;
}
