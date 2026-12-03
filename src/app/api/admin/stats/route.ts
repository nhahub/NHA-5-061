// GET /api/admin/stats: users by role, donations by status, reservations by status. Admins only.
import { NextResponse, connection } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getAdminCounters } from "@/lib/admin";

export const GET = handle(async () => {
  await connection();
  await requireUser("admin");
  return NextResponse.json(await getAdminCounters());
});
