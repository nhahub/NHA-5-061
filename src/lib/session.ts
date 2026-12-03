// The login "session": a signed JWT stored in an httpOnly cookie for 7 days.
// The token holds the user id and the user's sessionVersion at login time. Everything else is
// read fresh from the database; when sessionVersion goes up (password reset or change),
// every older token stops working (see lib/auth.ts).
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

/** Name of the login cookie (proxy.ts checks it too). */
export const SESSION_COOKIE = "fr_session";
/** How long a login lasts before the person must log in again. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

/** The key that signs the login tokens (JWT_SECRET in .env.local). Must be long, so tokens can't be faked. */
function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is missing or too short (min 32 chars). See .env.example.");
  }
  return new TextEncoder().encode(secret);
}

/** Sign a token for this user and save it in the cookie. */
export async function createSession(userId: number, sessionVersion: number): Promise<void> {
  const token = await new SignJWT({ sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript in the browser cannot read it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/** Read the cookie: the user id and session version, or null if missing, expired or tampered with. */
export async function readSession(): Promise<{ userId: number; sessionVersion: number } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    // Tokens made before session versions existed have no "sv": treat them as version 0.
    const sessionVersion = typeof payload.sv === "number" ? payload.sv : 0;
    return Number.isInteger(userId) && userId > 0 ? { userId, sessionVersion } : null;
  } catch {
    return null;
  }
}

/** Remove the cookie (log out). */
export async function clearSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
