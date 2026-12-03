// Simple rate limiting stored in the database (works across restarts and server processes).
// Each counted request adds a row; a key is blocked while it has `limit` rows inside the window.
// Keys look like "forgot:email:sara@x.com" or "forgot:ip:1.2.3.4".
import { ApiError } from "@/lib/api";
import { db } from "@/lib/db";

/** The visitor's IP address as seen by the server (first entry of x-forwarded-for behind a proxy). */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "local";
}

/**
 * Count one request for `key`. Throws 429 "rateLimited" (with the minutes to wait) when the key
 * already has `limit` requests within the last `windowMinutes`.
 */
export async function rateLimit(key: string, limit: number, windowMinutes: number): Promise<void> {
  const now = Date.now();
  const since = new Date(now - windowMinutes * 60_000);
  const hits = await db.rateLimitHit.findMany({
    where: { key, createdAt: { gte: since } },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  if (hits.length >= limit) {
    // the oldest counted request leaves the window first
    const freeAt = hits[0].createdAt.getTime() + windowMinutes * 60_000;
    throw new ApiError(429, "rateLimited", { minutes: Math.max(1, Math.ceil((freeAt - now) / 60_000)) });
  }
  await db.rateLimitHit.create({ data: { key } });
  // housekeeping: forget this key's requests older than a day
  await db.rateLimitHit.deleteMany({ where: { key, createdAt: { lt: new Date(now - 24 * 3_600_000) } } });
}

/** Rate-limit the same action both per email and per IP. */
export async function rateLimitBoth(
  action: string,
  email: string,
  request: Request,
  perEmail: { limit: number; minutes: number },
  perIp: { limit: number; minutes: number },
) {
  await rateLimit(`${action}:ip:${clientIp(request)}`, perIp.limit, perIp.minutes);
  await rateLimit(`${action}:email:${email.toLowerCase()}`, perEmail.limit, perEmail.minutes);
}
