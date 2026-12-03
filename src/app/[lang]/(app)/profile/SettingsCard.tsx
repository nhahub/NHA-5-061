// One card of the profile page (design: dark round icon, title, a short line, then the content).
// No hooks, so both the server page and the client forms can use it.
import { card } from "@/components/ui/styles";

/** A card with an icon, a title, a short line, and its content below. */
export function SettingsCard({
  icon: Icon,
  title,
  text,
  aside,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={`${card} p-5 sm:p-7`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-mint"
            aria-hidden
          >
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {text && <p className="text-sm text-muted">{text}</p>}
          </div>
        </div>
        {aside}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}
