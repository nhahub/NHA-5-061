// Shared Tailwind classes so every form looks the same (same design system as ui/button.ts).
// Inputs: 52px tall, 16px corners, a soft grey fill; focus = white, dark border + a soft mint ring.
import { button } from "@/components/ui/button";

/** A field's label above it. */
export const labelClass = "mb-1.5 block text-sm font-medium text-ink";

/** Text boxes, selects and text areas. */
export const inputClass =
  "min-h-13 w-full rounded-2xl border border-transparent bg-surface px-4.5 py-3 text-ink transition-[border-color,box-shadow,background-color] " +
  "placeholder:text-subtle hover:border-forest/15 " +
  "focus:border-primary focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-mint/60";

/** The big full-width submit button of a form. */
export const primaryButtonClass = button("primary", "lg", "w-full");

/** Red box for an error about the whole form (not one field). */
export const errorBoxClass = "rounded-2xl border border-danger/25 bg-danger/6 px-4 py-3 text-sm text-danger";
