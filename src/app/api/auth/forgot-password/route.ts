// POST /api/auth/forgot-password { email }: email a 6-digit reset code.
// The answer is ALWAYS the same ({ ok: true }), whether the email is registered or not,
// so nobody can use this page to find out who has an account. The limits count every email,
// registered or not, so they reveal nothing either.
import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { resendWaitSeconds, sendCode } from "@/lib/email-codes";
import { rateLimitBoth } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validation";

export const POST = handle(async (request: Request) => {
  const { email } = await parseBody(request, forgotPasswordSchema);
  await rateLimitBoth("forgot", email, request, { limit: 5, minutes: 60 }, { limit: 10, minutes: 60 });

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, status: true },
  });
  // Suspended accounts get nothing; a code younger than 60 seconds is simply not replaced
  // (a "please wait" error here would reveal that the account exists).
  if (user && user.status === "active" && (await resendWaitSeconds(user.id, "reset")) === 0) {
    try {
      await sendCode(user, "reset");
    } catch {
      // already logged by sendCode; the answer stays the same
    }
  }
  return NextResponse.json({ ok: true });
});
