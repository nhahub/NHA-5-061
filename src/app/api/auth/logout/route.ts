// POST /api/auth/logout: delete the session cookie.
import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { clearSession } from "@/lib/session";

export const POST = handle(async () => {
  await clearSession();
  return NextResponse.json({ ok: true });
});
