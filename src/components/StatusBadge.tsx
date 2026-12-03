"use client";

// Small pill with a colored dot showing a donation, reservation or user status (label translated).
import { useI18n } from "@/i18n/client";

// Pastel fill, matching text and a faint border (design system status chips).
const GOOD = { pill: "border-mint bg-mint/40 text-mint-ink", dot: "bg-mint-ink" };
/** Orange: waiting for something. */
const WAIT = { pill: "border-accent/40 bg-accent/15 text-accent-ink", dot: "bg-accent" };
/** Grey: finished. */
const DONE = { pill: "border-line bg-surface text-muted", dot: "bg-subtle" };
/** Red: cancelled, expired, removed or suspended. */
const BAD = { pill: "border-danger/25 bg-danger/8 text-danger", dot: "bg-danger" };

/** Which color each status gets. */
const styles: Record<string, { pill: string; dot: string }> = {
  available: GOOD,
  confirmed: GOOD,
  active: GOOD,
  reserved: WAIT,
  pending: WAIT,
  completed: DONE,
  expired: BAD,
  cancelled: BAD,
  removed: BAD,
  suspended: BAD,
};

/** The status pill, e.g. "● Reserved". */
export function StatusBadge({ status }: { status: string }) {
  const { f } = useI18n();
  const s = styles[status] ?? DONE;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${s.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
      {f.status(status)}
    </span>
  );
}
