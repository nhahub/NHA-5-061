"use client";

// The notifications list (design: food_rescue_notifications). Category pills filter it in the
// browser; clicking a notification marks it read and opens its link.
// After a change we fire "notifications:changed" so the navbar badge updates right away.
import {
  ArrowRight,
  Bell,
  BellRing,
  CalendarPlus,
  CircleCheck,
  CircleX,
  MapPin,
  PackageCheck,
  ShieldAlert,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useState } from "react";
import { NOTIFICATIONS_CHANGED } from "@/components/notification-events";
import { useI18n } from "@/i18n/client";
import { plural } from "@/i18n/core";

/** One notification as the page sends it (text already in the reader's language). */
type NotificationItem = {
  id: number;
  type: string;
  message: string;
  link: string | null;
  isRead: boolean;
  timeLabel: string; // "5 min ago" (computed on the server, in the page language)
  fullTime: string; // full date and time
};

/** The filter pills a notification can belong to. */
type Group = "nearby" | "reservations" | "reviews" | "admin";

/** An icon, a color and a group per notification type. */
const KIND: Record<string, { icon: React.ComponentType<{ className?: string }>; tone: string; group: Group }> = {
  donation_nearby: { icon: MapPin, tone: "bg-primary text-mint", group: "nearby" },
  reservation_created: { icon: CalendarPlus, tone: "bg-accent-soft text-accent-ink", group: "reservations" },
  reservation_confirmed: { icon: CircleCheck, tone: "bg-mint text-mint-ink", group: "reservations" },
  reservation_completed: { icon: PackageCheck, tone: "bg-primary text-mint", group: "reservations" },
  reservation_cancelled: { icon: CircleX, tone: "bg-danger/10 text-danger", group: "reservations" },
  review_received: { icon: Star, tone: "bg-accent-soft text-accent-ink", group: "reviews" },
  donation_removed: { icon: ShieldAlert, tone: "bg-danger/10 text-danger", group: "admin" },
  reservation_removed: { icon: ShieldAlert, tone: "bg-danger/10 text-danger", group: "admin" },
};
/** Used for a type that has no entry above. */
const FALLBACK = { icon: Bell, tone: "bg-surface text-muted", group: "admin" as Group };

/** Mark one notification (or all) as read on the server. */
async function markRead(body: { id: number } | { all: true }) {
  await fetch("/api/notifications", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
}

/** The list with its filter pills and "Mark all as read". */
export function NotificationList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [readIds, setReadIds] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "nearby" | "reservations" | "reviews">("all");

  const isRead = (n: NotificationItem) => n.isRead || readIds.has(n.id);
  const unread = items.filter((n) => !isRead(n)).length;

  async function open(n: NotificationItem) {
    if (!isRead(n)) {
      setReadIds((s) => new Set(s).add(n.id));
      await markRead({ id: n.id });
    }
    if (n.link) router.push(n.link);
    else router.refresh();
  }

  async function markAll() {
    setBusy(true);
    setReadIds(new Set(items.map((n) => n.id)));
    await markRead({ all: true });
    setBusy(false);
    router.refresh();
  }

  if (items.length === 0) {
    return <EmptyState icon={Bell} title={t.notifications.emptyTitle} text={t.notifications.emptyText} />;
  }

  const groupOf = (n: NotificationItem) => (KIND[n.type] ?? FALLBACK).group;
  const filters = (["all", "nearby", "reservations", "reviews"] as const)
    .map((key) => ({ key, count: key === "all" ? items.length : items.filter((n) => groupOf(n) === key).length }))
    .filter((x) => x.key === "all" || x.count > 0 || x.key === filter);
  const shown = filter === "all" ? items : items.filter((n) => groupOf(n) === filter);
  const kindLabel: Record<Group, string> = {
    nearby: t.notifications.kinds.nearby,
    reservations: t.notifications.kinds.reservation,
    reviews: t.notifications.kinds.review,
    admin: t.notifications.kinds.admin,
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t.notifications.filtersLabel}
          className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1"
        >
          {filters.map(({ key, count }) => {
            const on = key === filter;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(key)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  on ? "bg-primary text-white shadow-sm" : "text-muted hover:text-primary"
                }`}
              >
                {t.notifications.filters[key]}
                <span className={`rounded-full px-2 py-0.5 text-xs ${on ? "bg-white/15" : "bg-white/70"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
            {unread > 0 && <span className="h-2 w-2 rounded-full bg-secondary" aria-hidden />}
            {unread > 0 ? plural(locale, t.notifications.unread, unread) : t.notifications.allCaughtUp}
          </p>
          <button
            type="button"
            onClick={markAll}
            disabled={busy || unread === 0}
            className={button("ghost", "sm", "bg-surface")}
          >
            <CircleCheck className="h-4 w-4" aria-hidden />
            {t.notifications.markAll}
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-5 rounded-[20px] bg-surface px-6 py-10 text-center text-sm text-muted">
          {t.notifications.noneInFilter}
        </p>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">
          {shown.map((n) => {
            const read = isRead(n);
            const kind = KIND[n.type] ?? FALLBACK;
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => open(n)}
                  data-unread={read ? undefined : "true"}
                  className={`group flex w-full items-start gap-4 rounded-[20px] border-s-4 p-5 text-start transition-colors ${
                    read
                      ? "border-transparent bg-surface/70 hover:bg-surface"
                      : "border-mint bg-white shadow-card hover:shadow-lift"
                  }`}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${kind.tone}`}>
                    <kind.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-secondary uppercase">
                        {!read && (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-secondary"
                            role="img"
                            aria-label={t.notifications.unreadDot}
                          />
                        )}
                        {kindLabel[kind.group]}
                      </span>
                      <span className="text-xs text-muted" title={n.fullTime}>
                        {n.timeLabel}
                      </span>
                    </span>
                    <span className={`mt-1.5 block leading-relaxed ${read ? "text-muted" : "font-semibold text-ink"}`}>
                      {n.message}
                    </span>
                    {n.link && (
                      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-secondary group-hover:text-primary">
                        {t.notifications.open}
                        <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {unread === 0 && (
        <div className="mt-8 flex flex-col items-center rounded-[28px] bg-white px-6 py-12 text-center shadow-card">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mint/60 text-mint-ink">
            <BellRing className="h-7 w-7" aria-hidden />
          </span>
          <p className="mt-4 text-xl font-semibold text-ink">{t.notifications.allCaughtUp}</p>
          <p className="mt-2 max-w-md text-sm text-muted">{t.notifications.caughtUpText}</p>
        </div>
      )}
    </>
  );
}
