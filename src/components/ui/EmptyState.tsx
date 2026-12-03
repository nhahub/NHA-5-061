// "Nothing here yet" box with an icon, a short text and (optionally) the next action.
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  className = "",
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center rounded-2xl border border-dashed border-forest/20 bg-white/60 px-6 py-12 text-center ${className}`}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint/60 text-primary">
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-primary">{title}</h2>
      {text && <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
