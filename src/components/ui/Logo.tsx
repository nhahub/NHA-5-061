// Brand mark: a leaf held in a bowl (food that is saved), plus the name.
// `tone="light"` for dark backgrounds (footer).
function LogoMark({ className = "h-9 w-9", tile = "#012d1d" }: { className?: string; tile?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="11" fill={tile} />
      {/* leaf */}
      <path d="M20.5 8.5c6.2 1.2 9.3 5.6 8.2 11.6-5.9.6-10.5-2.4-11.3-8.3-.1-1.2 1.6-3.5 3.1-3.3z" fill="#c6f0da" />
      <path d="M19 12.5c2.2 2.4 4.4 4.6 7.6 6.6" stroke="#1a4331" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      {/* bowl */}
      <path d="M9 22h22c0 5.8-4.9 10-11 10S9 27.8 9 22z" fill="#fdac6a" />
      <path d="M7.5 22h25" stroke="#fdac6a" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Mark + name. `sub` is a small second line (the name in the other language, as in the design).
 * `tone="light"` for dark backgrounds (footer).
 */
export function Logo({ name, sub, tone = "dark" }: { name: string; sub?: string; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* on the dark footer the tile is a lighter green so it doesn't disappear */}
      <LogoMark tile={light ? "#1a4331" : "#012d1d"} className="h-10 w-10" />
      <span className="flex flex-col leading-tight">
        <span className={`font-heading text-lg font-semibold tracking-tight ${light ? "text-white" : "text-primary"}`}>
          {name}
        </span>
        {sub && (
          <span
            lang={/[؀-ۿ]/.test(sub) ? "ar" : "en"}
            className={`text-[11px] font-medium ${light ? "text-white/60" : "text-muted"}`}
          >
            {sub}
          </span>
        )}
      </span>
    </span>
  );
}
