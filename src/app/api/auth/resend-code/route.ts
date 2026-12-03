// POST /api/auth/resend-code: email a new verification code to the logged-in user.
// Once every 60 seconds ("resendTooSoon"), and at most 5 per hour per email and 20 per IP.
import { NextResponse } from "next/server";
import { ApiError, handle } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { RESEND_SECONDS, resendWaitSeconds, sendCode } from "@/lib/email-codes";
import { rateLimitBoth } from "@/lib/rate-limit";

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  if (user.emailVerifiedAt) throw new ApiError(400, "alreadyVerified");
  // a press during the 60-second wait is answered without counting it against the hourly limit
  const wait = await resendWaitSeconds(user.id, "verify");
  if (wait > 0) throw new ApiError(429, "resendTooSoon", { seconds: wait });
  await rateLimitBoth("verify-send", user.email, request, { limit: 5, minutes: 60 }, { limit: 20, minutes: 60 });
  await sendCode(user, "verify");
  return NextResponse.json({ ok: true, resendIn: RESEND_SECONDS });
});
