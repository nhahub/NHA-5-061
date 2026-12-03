// POST /api/auth/register: create a donor or receiver account, log them in, and email a
// 6-digit code to confirm the address. Until it's confirmed the account can log in and look
// around, but can't post donations, reserve or rate (see requireVerifiedUser).
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { ApiError, handle, parseBody } from "@/lib/api";
import { publicUserSelect } from "@/lib/auth";
import { sendCode } from "@/lib/email-codes";
import { hashPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { registerSchema } from "@/lib/validation";

export const POST = handle(async (request: Request) => {
  // each sign-up sends an email: at most 10 new accounts per hour from one IP
  await rateLimit(`register:ip:${clientIp(request)}`, 10, 60);
  const { password, ...data } = await parseBody(request, registerSchema);

  const existing = await db.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) throw new ApiError(409, "emailTaken");

  let user;
  try {
    user = await db.user.create({
      data: { ...data, passwordHash: await hashPassword(password) },
      select: publicUserSelect,
    });
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the unique index catches it.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "emailTaken");
    }
    throw error;
  }

  await createSession(user.id, 0); // a new account starts at session version 0

  // The account exists even if the email fails; the person can press "Resend code" later.
  let codeSent = true;
  try {
    await sendCode(user, "verify");
  } catch {
    codeSent = false;
  }
  return NextResponse.json({ user, codeSent }, { status: 201 });
});
