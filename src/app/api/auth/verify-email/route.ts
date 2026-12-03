// POST /api/auth/verify-email { code }: confirm the logged-in user's email with the 6-digit code.
import { NextResponse } from "next/server";
import { ApiError, handle, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkCode } from "@/lib/email-codes";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { verifyEmailSchema } from "@/lib/validation";

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  if (user.emailVerifiedAt) throw new ApiError(400, "alreadyVerified");
  // on top of the 5 tries per code: at most 30 tries per 15 minutes per IP and per account
  await rateLimit(`verify:ip:${clientIp(request)}`, 30, 15);
  await rateLimit(`verify:user:${user.id}`, 30, 15);

  const { code } = await parseBody(request, verifyEmailSchema);
  await checkCode(user.id, "verify", code);
  await db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
  return NextResponse.json({ ok: true });
});
