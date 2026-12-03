// Pieces the three dashboard views share: section titles, number cards, the forward arrow, types.
import Link from "next/link";
import { Forward } from "@/components/ui/Forward";
import { card, noArrow, sectionTitle } from "@/components/ui/styles";
import { getCurrentUser } from "@/lib/auth";

/** The logged-in user, as getCurrentUser returns it (never null here: the page sends guests to /login). */
export type User = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
/** The page's search params (?tab=..., ?lat=...), as Next passes them. */
export type SearchParams = PageProps<"/[lang]/dashboard">["searchParams"];

/** A section title with an optional "see all →" link on the other side. */
export function SectionHead({
  title,
  link,
  id,
}: {
  title: string;
  link?: { href: string; label: string };
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id={id} className={sectionTitle}>
        {title}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline"
        >
          {noArrow(link.label)}
          <Forward />
        </Link>
      )}
    </div>
  );
}

/** One number card (design: icon in a soft circle in the corner, big number, small note). */
export function DashStat({
  label,
  value,
  icon: Icon,
  note,
  tone = "mint",
  highlight = false,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  note?: React.ReactNode;
  tone?: "mint" | "amber" | "dark";
  highlight?: boolean;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={`relative overflow-hidden p-5 ${dark ? "rounded-[20px] bg-primary text-white shadow-lift" : card} ${highlight ? "ring-2 ring-accent/50" : ""}`}
    >
      <span
        aria-hidden
        className={`absolute -inset-e-6 -top-6 flex h-24 w-24 items-end justify-start rounded-full p-6 ${
          dark
            ? "bg-white/10 text-mint"
            : tone === "amber"
              ? "bg-accent-soft/60 text-accent-ink"
              : "bg-mint/50 text-mint-ink"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <dl className="flex flex-col">
        <dt className={`pe-16 text-sm ${dark ? "text-white/70" : "text-muted"}`}>{label}</dt>
        <dd className={`mt-6 font-heading text-4xl font-semibold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
          {value}
        </dd>
        {note && <dd className="mt-1.5 text-xs">{note}</dd>}
      </dl>
    </div>
  );
}
