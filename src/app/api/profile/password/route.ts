// POST /api/profile/password: change password. Needs the current password.
import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { changePassword, changePasswordSchema } from "@/lib/users";

export const POST = handle(async (request: Request) => {
  const user = await requireUser();
  const input = await parseBody(request, changePasswordSchema);
  const sessionVersion = await changePassword(user.id, input);
  await createSession(user.id, sessionVersion); // other devices are logged out; this one stays in
  return NextResponse.json({ ok: true });
});
