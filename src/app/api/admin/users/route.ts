// GET /api/admin/users?q=&role=: search users. Admins only.
import { NextResponse, connection } from "next/server";
import { handle, parseQuery } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { adminUsersQuery, listUsers } from "@/lib/admin";

export const GET = handle(async (request: Request) => {
  await connection();
  await requireUser("admin");
  const filters = parseQuery(request, adminUsersQuery);
  return NextResponse.json({ users: await listUsers(filters) });
});
