// GET /api/auth/me: who am I? 401 if logged out, 403 if suspended.
import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const GET = handle(async () => {
  const user = await requireUser();
  return NextResponse.json({ user });
});
