// GET   /api/notifications: my latest 50 notifications + unread count.
//       ?countOnly=1 returns just { unreadCount } (used by the navbar badge every 30 s).
// PATCH /api/notifications: mark as read. Body: { id: 12 } for one, or { all: true }.
import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, handle, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const GET = handle(async (request: Request) => {
  await connection();
  const user = await requireUser();
  const unreadCount = await db.notification.count({ where: { userId: user.id, isRead: false } });

  if (new URL(request.url).searchParams.get("countOnly") === "1") {
    return NextResponse.json({ unreadCount });
  }

  const notifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 50,
  });
  return NextResponse.json({ notifications, unreadCount });
});

/** Body of PATCH: { id: 12 } marks one as read, { all: true } marks every one. */
const markSchema = z.union(
  [z.object({ id: z.number().int().positive() }).strict(), z.object({ all: z.literal(true) }).strict()],
  { error: "markInvalid" },
);

export const PATCH = handle(async (request: Request) => {
  const user = await requireUser();
  const body = await parseBody(request, markSchema);

  const { count } = await db.notification.updateMany({
    where: { userId: user.id, isRead: false, ...("id" in body ? { id: body.id } : {}) },
    data: { isRead: true },
  });

  if ("id" in body && count === 0) {
    // Either not mine / doesn't exist, or already read.
    const exists = await db.notification.count({ where: { id: body.id, userId: user.id } });
    if (!exists) throw new ApiError(404, "notificationNotFound");
  }

  const unreadCount = await db.notification.count({ where: { userId: user.id, isRead: false } });
  return NextResponse.json({ updated: count, unreadCount });
});
