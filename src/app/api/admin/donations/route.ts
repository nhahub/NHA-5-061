// GET /api/admin/donations?q=&status=: every donation, any status. Admins only.
import { NextResponse, connection } from "next/server";
import { handle, parseQuery } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { adminDonationsQuery, listAllDonations } from "@/lib/admin";

export const GET = handle(async (request: Request) => {
  await connection();
  await requireUser("admin");
  const filters = parseQuery(request, adminDonationsQuery);
  return NextResponse.json({ donations: await listAllDonations(filters) });
});
