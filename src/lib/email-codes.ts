// One-time 6-digit codes sent by email: "verify" (confirm the email) and "reset" (forgot password).
// - random (crypto.randomInt), stored only as an HMAC-SHA256 hash keyed with the server secret,
//   so a copy of the database does not reveal codes (and can't be brute-forced without the secret)
// - expire after 10 minutes, used once, a new code replaces the old one
// - 5 wrong tries and the code stops working
// - a new code at most once every 60 seconds
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { codeEmail } from "@/lib/email-templates";
import { sendMail } from "@/lib/mailer";
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale, isLocale } from "@/i18n/config";

/** "verify" = confirm the email address, "reset" = forgot password. */
type CodePurpose = "verify" | "reset";

/** How long a code works. */
const CODE_MINUTES = 10;
/** Wrong tries allowed before the code stops working. */
const MAX_ATTEMPTS = 5;
/** Wait at least this long before asking for a new code. */
export const RESEND_SECONDS = 60;

/** The server secret (JWT_SECRET) used to hash the codes. */
function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET is missing or too short (see .env.example).");
  return value;
}

/** Keyed hash of a code, bound to the user and the purpose (a verify code can't reset a password). */
function hashCode(userId: number, purpose: CodePurpose, code: string): string {
  return createHmac("sha256", secret()).update(`${purpose}:${userId}:${code}`).digest("hex");
}

/** Compare two hashes in constant time (so the time taken doesn't leak how much matched). */
function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The language for the email: the visitor's language cookie. */
async function requestLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Seconds until a new code may be sent (0 = now). */
export async function resendWaitSeconds(userId: number, purpose: CodePurpose, now = new Date()): Promise<number> {
  const last = await db.emailCode.findFirst({
    where: { userId, purpose },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (!last) return 0;
  const wait = RESEND_SECONDS - Math.floor((now.getTime() - last.createdAt.getTime()) / 1000);
  return Math.max(0, wait);
}

/**
 * Make a new code (older unused ones stop working) and email it.
 * Throws 429 "resendTooSoon" if the last code is younger than 60 seconds.
 */
export async function sendCode(user: { id: number; name: string; email: string }, purpose: CodePurpose) {
  const wait = await resendWaitSeconds(user.id, purpose);
  if (wait > 0) throw new ApiError(429, "resendTooSoon", { seconds: wait });

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();
  await db.$transaction([
    db.emailCode.updateMany({ where: { userId: user.id, purpose, usedAt: null }, data: { usedAt: now } }),
    db.emailCode.create({
      data: {
        userId: user.id,
        purpose,
        codeHash: hashCode(user.id, purpose, code),
        expiresAt: new Date(now.getTime() + CODE_MINUTES * 60_000),
      },
    }),
  ]);

  try {
    await sendMail(codeEmail({ locale: await requestLocale(), purpose, to: user.email, name: user.name, code }));
  } catch (error) {
    console.error("Email could not be sent", error);
    throw new ApiError(502, "emailSendFailed");
  }
}

/**
 * Check a code. Wrong -> one more attempt counted ("codeInvalid", or "codeTooManyAttempts" on
 * the 5th). Right -> the code is used up. Only the newest unused code counts.
 */
export async function checkCode(userId: number, purpose: CodePurpose, code: string, now = new Date()) {
  const current = await db.emailCode.findFirst({
    where: { userId, purpose, usedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!current) throw new ApiError(400, "codeInvalid");
  if (current.attempts >= MAX_ATTEMPTS) throw new ApiError(400, "codeTooManyAttempts");
  if (current.expiresAt <= now) throw new ApiError(400, "codeExpired");

  if (!sameHash(current.codeHash, hashCode(userId, purpose, code))) {
    const { attempts } = await db.emailCode.update({
      where: { id: current.id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    throw new ApiError(400, attempts >= MAX_ATTEMPTS ? "codeTooManyAttempts" : "codeInvalid");
  }

  // Use it once: only succeeds if nobody used it in the meantime.
  const used = await db.emailCode.updateMany({
    where: { id: current.id, usedAt: null },
    data: { usedAt: now },
  });
  if (used.count !== 1) throw new ApiError(400, "codeInvalid");
}
