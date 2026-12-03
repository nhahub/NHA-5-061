// PATCH /api/profile: the logged-in user edits name, phone, address and location.
// Email and role are not accepted (unknown fields are rejected).
import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { updateProfile, updateProfileSchema } from "@/lib/users";

export const PATCH = handle(async (request: Request) => {
  const user = await requireUser();
  const changes = await parseBody(request, updateProfileSchema);
  const updated = await updateProfile(user.id, changes);
  return NextResponse.json({ user: updated });
});
