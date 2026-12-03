// Shared surface styles (same look everywhere).
export const card = "rounded-[20px] border border-forest/6 bg-white shadow-card";
/** A card that lifts a little when the mouse is over it. */
export const cardHover = "transition duration-300 hover:-translate-y-0.5 hover:shadow-lift";
/** The title of a section inside a page. */
export const sectionTitle = "text-lg font-semibold tracking-tight text-primary sm:text-xl";
/** Small uppercase label above a section title ("FOR DONORS"). */
export const eyebrow = "text-xs font-semibold uppercase tracking-[0.08em] text-secondary";

/** Dictionary strings sometimes carry an arrow ("Back to all food ←"); with an icon next to it we drop it. */
export const noArrow = (text: string) => text.replace(/^\s*[←→]\s*|\s*[←→]\s*$/g, "");
