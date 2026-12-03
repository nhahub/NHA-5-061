// A donation's photo. The donor's uploaded photo always comes first; without one we show a
// stock photo of the food type (public/images/food, see CREDITS.md). That fallback is decorative
// (alt=""), because the food type is always written next to it.
// fallback="icon" shows a plain icon tile instead (the photo picker's "no photo yet" state).
// No hooks, so it works in server and client components alike. Size it with `className`.
//
// Speed: photos go through Next's image optimizer, so the browser downloads a file sized for the
// place it is shown (`size`): a 64px thumbnail gets a small file, not the full photo.
// `priority` is for the one big photo at the top of a page (loaded first, not lazily).
import Image from "next/image";
import { FOOD_TYPES } from "@/lib/donation-rules";
import { photoUrl } from "@/lib/photo-url";

/** Emoji shown when there is no photo at all (photo picker only). */
const ICONS: Record<string, string> = {
  cooked_meals: "🍲",
  bakery: "🥖",
  fruits_vegetables: "🥕",
  dairy: "🥛",
  meat_poultry: "🍗",
  canned_goods: "🥫",
  dry_goods: "🌾",
  beverages: "🧃",
  other: "🍽️",
};

/** How wide the photo is shown, for the browser to pick the right file. */
const SIZES = {
  /** small square in a list row (h-14 / h-16) */
  thumb: "64px",
  /** map popup */
  popup: "176px",
  /** card in a grid */
  card: "(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw",
  /** the big photo at the top of a page */
  large: "(min-width: 1024px) 720px, 100vw",
} as const;

/** The stock photo for a food type (unknown types use "other"). */
export function foodTypePhoto(foodType: string) {
  return `/images/food/${(FOOD_TYPES as readonly string[]).includes(foodType) ? foodType : "other"}.webp`;
}

/** The donation's photo (uploaded one, or the food type's stock photo, or an icon tile). */
export function DonationPhoto({
  imageFile,
  foodType,
  alt,
  className = "",
  iconClass = "text-5xl",
  label,
  fallback = "photo",
  size = "card",
  priority = false,
}: {
  imageFile: string | null;
  foodType: string;
  /** Describes the uploaded photo, e.g. "Photo of Bakery & bread". */
  alt: string;
  className?: string;
  iconClass?: string;
  /** Text under the icon (fallback="icon" only). */
  label?: string;
  fallback?: "photo" | "icon";
  size?: keyof typeof SIZES;
  priority?: boolean;
}) {
  if (imageFile || fallback === "photo") {
    return (
      <Image
        src={imageFile ? photoUrl(imageFile) : foodTypePhoto(foodType)}
        alt={imageFile ? alt : ""}
        // the real size comes from className (object-cover); these only set the aspect hint
        width={800}
        height={500}
        sizes={SIZES[size]}
        preload={priority}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className={`object-cover ${imageFile ? "" : "bg-surface"} ${className}`}
      />
    );
  }
  return (
    <div className={`flex flex-col items-center justify-center gap-1 bg-surface ${className}`} aria-hidden>
      <span className={`leading-none ${iconClass}`}>{ICONS[foodType] ?? ICONS.other}</span>
      {label && <span className="text-sm font-medium text-forest">{label}</span>}
    </div>
  );
}
