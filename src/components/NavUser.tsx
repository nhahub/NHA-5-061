// Reads who is logged in (and their unread notifications) on the server,
// then hands it to the interactive navbar part (NavActions).
import { NavActions } from "@/components/nav/NavActions";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/** The account part of the public navbar, with the user read on the server. */
export async function NavUser() {
  const user = await getCurrentUser();
  if (!user) return <NavActions user={null} unread={0} />;

  const unread = await db.notification.count({ where: { userId: user.id, isRead: false } });
  return <NavActions user={{ name: user.name, email: user.email, role: user.role }} unread={unread} />;
}
