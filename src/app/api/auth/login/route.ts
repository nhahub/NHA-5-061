// POST /api/auth/login: check email + password, then set the session cookie.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ApiError, handle, parseBody } from "@/lib/api";
import { publicUserSelect } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

// Used when the email doesn't exist, so the response takes the same time
// either way (an attacker can't tell which emails are registered).
const dummyHash = hashPassword("dummy-password-for-timing");

export const POST = handle(async (request: Request) => {
  const { email, password } = await parseBody(request, loginSchema);

  const account = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, status: true, sessionVersion: true },
  });
  const passwordOk = await verifyPassword(password, account?.passwordHash ?? (await dummyHash));

  if (!account || !passwordOk) throw new ApiError(401, "invalidCredentials");
  if (account.status === "suspended") throw new ApiError(403, "suspended");

  await createSession(account.id, account.sessionVersion);

  // Send back only the safe fields (never the password hash).
  const user = await db.user.findUnique({ where: { id: account.id }, select: publicUserSelect });
  return NextResponse.json({ user });
});
