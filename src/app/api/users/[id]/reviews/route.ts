// GET /api/users/[id]/reviews: public. The user's name, role and rating, and the reviews they
// received (reviewer name only). Never email or phone. Suspended users: 404.
import { NextResponse, connection } from "next/server";
import { ApiError, handle, parseId } from "@/lib/api";
import { listReviewsFor } from "@/lib/reviews";
import { getPublicProfile } from "@/lib/users";

export const GET = handle(async (_request: Request, ctx: RouteContext<"/api/users/[id]/reviews">) => {
  await connection();
  const id = parseId((await ctx.params).id);
  const user = await getPublicProfile(id);
  if (!user) throw new ApiError(404, "userNotFound");
  const reviews = await listReviewsFor(id);
  return NextResponse.json({ user, reviews });
});
