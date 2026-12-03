// Link tabs (each tab is its own URL, so it can be shared and works without JavaScript).
// Design: a soft grey pill; the current tab is white with a small green dot.
import Link from "next/link";

/** A row of tabs; each tab is a link. `label` names the row for screen readers. */
export function Tabs({
  label,
  tabs,
  className = "mt-6",
}: {
  label: string;
  tabs: { href: string; label: string; active: boolean; count?: React.ReactNode }[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={`max-w-full overflow-x-auto ${className}`}>
      <ul className="inline-flex gap-1 rounded-full bg-surface p-1">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                tab.active ? "bg-white text-primary shadow-sm" : "text-muted hover:text-primary"
              }`}
            >
              {tab.active && <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden />}
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${tab.active ? "bg-mint/60 text-mint-ink" : "bg-white/70 text-muted"}`}
                >
                  {tab.count}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
