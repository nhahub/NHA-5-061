// Five stars, filled up to `value` (rounded to the nearest whole star). Decorative only:
// put the number in text next to it (or pass `label` for screen readers).
export function Stars({ value, label, size = "text-base" }: { value: number; label?: string; size?: string }) {
  const filled = Math.round(value);
  return (
    <span
      className={`inline-flex shrink-0 leading-none ${size}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= filled ? "text-accent" : "text-ink/20"}>
          ★
        </span>
      ))}
    </span>
  );
}
