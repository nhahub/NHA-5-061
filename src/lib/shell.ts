// What the app shell (sidebar + top bar) needs about the logged-in user: who they are,
// unread notifications, and their open reservations (pending or confirmed).
// cache(): the sidebar and the top bar both ask, but the database is read once per request.
import { cache } from "react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACTIVE_STATUSES } from "@/lib/reservations";

/** The logged-in user, unread notifications and open reservations (null for guests). */
export const getShellInfo = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const open = { in: [...ACTIVE_STATUSES] };
  const [unread, openReservations] = await Promise.all([
    db.notification.count({ where: { userId: user.id, isRead: false } }),
    user.role === "donor"
      ? db.reservation.count({ where: { status: open, donation: { donorId: user.id } } })
      : user.role === "receiver"
        ? db.reservation.count({ where: { status: open, receiverId: user.id } })
        : 0,
  ]);

  return {
    user: { name: user.name, email: user.email, role: user.role },
    unread,
    openReservations,
  };
});
