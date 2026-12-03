"use client";

// Round bell button with the unread count (live, see useUnreadCount).
import { Bell } from "lucide-react";
import Link from "next/link";
import { useUnreadCount } from "@/components/useUnreadCount";
import { fmt } from "@/i18n/core";
import { useI18n } from "@/i18n/client";

/** Bell link to /notifications with a red count. `initialCount` comes from the server. */
export function NotificationBell({ initialCount }: { initialCount: number }) {
  const { t } = useI18n();
  const count = useUnreadCount(initialCount);
  const label = count > 0 ? fmt(t.nav.notificationsUnread, { count }) : t.nav.notifications;

  return (
    <Link
      href="/notifications"
      aria-label={label}
      title={label}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface text-muted transition-colors hover:bg-surface-high hover:text-primary"
    >
      <Bell className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -inset-e-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-cream">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
