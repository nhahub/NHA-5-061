// POST /api/auth/reset-password { email, code, newPassword }: set a new password with the code.
// An unknown email gets the same "codeInvalid" answer as a wrong code.
// Afterwards every existing login (on any device) stops working: sessionVersion goes up.
import { NextResponse } from "next/server";
import { ApiError, handle, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { checkCode } from "@/lib/email-codes";
import { hashPassword } from "@/lib/password";
import { rateLimitBoth } from "@/lib/rate-limit";
import { clearSession } from "@/lib/session";
import { resetPasswordSchema } from "@/lib/validation";

export const POST = handle(async (request: Request) => {
  const { email, code, newPassword } = await parseBody(request, resetPasswordSchema);
  await rateLimitBoth("reset", email, request, { limit: 10, minutes: 15 }, { limit: 30, minutes: 15 });

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, status: true, emailVerifiedAt: true },
  });
  if (!user || user.status !== "active") throw new ApiError(400, "codeInvalid");

  await checkCode(user.id, "reset", code);
  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      sessionVersion: { increment: 1 }, // log out everywhere
      // getting the code proves the person reads this inbox: count it as a confirmed email
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
    },
  });
  await clearSession(); // this browser too: log in again with the new password
  return NextResponse.json({ ok: true });
});
