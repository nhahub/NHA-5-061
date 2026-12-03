// PATCH /api/admin/users/[id] { status: "active" | "suspended" }. Admins only; not on yourself.
import { NextResponse } from "next/server";
import { handle, parseBody, parseId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { setUserStatus, setUserStatusSchema } from "@/lib/admin";

export const PATCH = handle(async (request: Request, ctx: RouteContext<"/api/admin/users/[id]">) => {
  const admin = await requireUser("admin");
  const id = parseId((await ctx.params).id);
  const { status } = await parseBody(request, setUserStatusSchema);
  return NextResponse.json({ user: await setUserStatus(admin, id, status) });
});
