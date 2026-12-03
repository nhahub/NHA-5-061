// /notifications: my latest 50 notifications, unread ones highlighted.
// Each message is written in the visitor's language from its type + saved params.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { getI18n, pageTitle } from "@/i18n/server";
import { notificationText } from "@/i18n/notification-text";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { NotificationList } from "./NotificationList";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("notifications") };
}

/** The page frame; the list waits for the login check and the database. */
export default async function NotificationsPage() {
  const { t } = await getI18n();

  return (
    <main className="flex-1 pb-16">
      <Container className="max-w-4xl pt-8 sm:pt-10">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.notifications.title}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t.notifications.subtitle}</p>
      </Container>
      <Container className="max-w-4xl pt-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
          <Content />
        </Suspense>
      </Container>
    </main>
  );
}

/** Reads my latest 50 notifications and writes each one in my language. */
async function Content() {
  const [{ t, f }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login");

  const rows = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 50,
  });

  const now = new Date();
  const items = rows.map((n) => ({
    id: n.id,
    type: n.type,
    message: notificationText(t, f, n.type, n.params, n.message),
    link: n.link,
    isRead: n.isRead,
    timeLabel: f.timeAgo(n.createdAt, now),
    fullTime: f.dateTime(n.createdAt),
  }));

  return <NotificationList items={items} />;
}
