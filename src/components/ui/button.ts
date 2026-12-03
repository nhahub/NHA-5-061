// One button style for the whole app. Returns class names, so it works on <button> and <Link>:
//   <Link href="/register" className={button("accent", "lg")}>…</Link>
//   <button className={button("secondary", "sm", "w-full")}>…</button>
// Design system: every button is a pill; "lg" is 48px+ tall for easy tapping.
type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger" | "dangerSolid" | "light" | "glass";
/** sm = small, md = normal, lg = big (forms, main actions). */
type ButtonSize = "sm" | "md" | "lg";

/** Classes every button has. */
const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold " +
  "transition-colors duration-200 disabled:pointer-events-none disabled:opacity-60";

/** Colors of each kind of button. */
const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white shadow-[0_4px_16px_rgb(1_45_29/0.12)] hover:bg-forest",
  accent: "bg-accent text-primary shadow-[0_8px_24px_rgb(253_172_106/0.28)] hover:bg-accent-strong",
  secondary: "border-[1.5px] border-primary bg-transparent text-primary hover:bg-primary/4",
  ghost: "text-muted hover:bg-surface hover:text-primary",
  danger: "border-[1.5px] border-danger/40 bg-white text-danger hover:bg-danger/5",
  dangerSolid: "bg-danger text-white shadow-sm hover:bg-danger/90", // final, destructive actions
  light: "border border-white/25 text-white hover:bg-white/10", // on dark backgrounds
  glass: "glass-dark text-white hover:bg-white/20", // on photos
};

/** Height, padding and text size of each size. */
const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-6 text-sm",
  lg: "min-h-12 px-7 py-3 text-base",
};

/** The class names for a button. `extra` adds your own classes at the end. */
export function button(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}
