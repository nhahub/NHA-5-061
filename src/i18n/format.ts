// Dates, times and quantities in the chosen language. Always Cairo time and
// digits 0-9, so the server and every visitor see exactly the same text.
import { type Locale, intlLocale } from "./config";
import { fmt, plural } from "./core";
import type { Dictionary } from "./dictionaries/en";

/** Every date and time on the site is shown in Cairo time. */
export const APP_TIME_ZONE = "Africa/Cairo";

/** The `f` object: f.dateTime(...), f.number(...), f.quantity(...), etc. */
export type Formatter = ReturnType<typeof createFormatter>;

/**
 * Build the formatters for one language. Pages get it as `f` from getI18n() / useI18n().
 * The Intl formatters are made once here and reused (making them is slow).
 */
export function createFormatter(locale: Locale, t: Dictionary) {
  const tag = intlLocale(locale);
  const dayTime = new Intl.DateTimeFormat(tag, {
    timeZone: APP_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const timeOnly = new Intl.DateTimeFormat(tag, {
    timeZone: APP_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const dateOnly = new Intl.DateTimeFormat(tag, {
    timeZone: APP_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE });
  // For calendar days given as "2026-11-28" (already a Cairo day, so formatted in UTC).
  const dayShort = new Intl.DateTimeFormat(tag, { timeZone: "UTC", day: "numeric", month: "short" });
  const dayLong = new Intl.DateTimeFormat(tag, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  const number = new Intl.NumberFormat(tag, { maximumFractionDigits: 2 });

  const dateTime = (date: Date) => dayTime.format(date);

  return {
    dateTime,

    /** A calendar day "2026-11-28" -> "28 Nov" (short) or "Saturday 28 November" (long). */
    day(key: string, style: "short" | "long" = "short") {
      const date = new Date(`${key}T12:00:00Z`);
      return (style === "short" ? dayShort : dayLong).format(date);
    },

    /** "28 November 2026" / "28 نوفمبر 2026". */
    date: (date: Date) => dateOnly.format(date),

    /** "Fri 28 Nov, 6:00 pm – 9:00 pm" (two full dates if it spans days). */
    pickupWindow(start: Date, end: Date) {
      const sameDay = dayKey.format(start) === dayKey.format(end);
      return `${dayTime.format(start)} – ${sameDay ? timeOnly.format(end) : dayTime.format(end)}`;
    },

    /** "Expires in 5 hrs" / "ينتهي خلال 5 ساعات". */
    expiresIn(expiry: Date, now: Date) {
      const hours = (expiry.getTime() - now.getTime()) / 3_600_000;
      if (hours <= 0) return t.time.expired;
      if (hours < 1) return t.time.expiresSoon;
      if (hours < 48) return plural(locale, t.time.expiresInHours, Math.floor(hours));
      return plural(locale, t.time.expiresInDays, Math.floor(hours / 24));
    },

    /** "5 min ago" / "منذ 5 دقائق", then the full date after a week. */
    timeAgo(date: Date, now: Date) {
      const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
      if (minutes < 1) return t.time.justNow;
      if (minutes < 60) return plural(locale, t.time.minutesAgo, minutes);
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return plural(locale, t.time.hoursAgo, hours);
      const days = Math.floor(hours / 24);
      if (days < 7) return plural(locale, t.time.daysAgo, days);
      return dateTime(date);
    },

    /** Translated label of a food type stored in English ("bakery" -> "مخبوزات وخبز"). */
    food(foodType: string) {
      return t.foodTypes[foodType as keyof Dictionary["foodTypes"]] ?? foodType;
    },

    /** Translated status label ("reserved" -> "محجوز"). */
    status(status: string) {
      return t.status[status as keyof Dictionary["status"]] ?? status;
    },

    /** "10 meals" / "10 وجبات" (unit word agrees with the number). */
    quantity(qty: number, unit: string) {
      const forms = t.units[unit as keyof Dictionary["units"]];
      const unitText = forms ? plural(locale, forms, qty) : unit;
      return fmt(t.donation.quantity, { qty: number.format(qty), unit: unitText });
    },

    /** "10 meals of cooked meals" / "10 وجبات من وجبات مطبوخة". */
    quantityOf(qty: number, unit: string, foodType: string) {
      const forms = t.units[unit as keyof Dictionary["units"]];
      const unitText = forms ? plural(locale, forms, qty) : unit;
      const food = t.foodTypes[foodType as keyof Dictionary["foodTypes"]] ?? foodType;
      return fmt(t.donation.quantityOf, {
        qty: number.format(qty),
        unit: unitText,
        // Mid-sentence in English: "10 meals of cooked meals" (Arabic has no capitals).
        food: locale === "en" ? food.toLowerCase() : food,
      });
    },

    /** Unit name for lists, in its general plural form ("meals" / "وجبات"). */
    unitName(unit: string) {
      const forms = t.units[unit as keyof Dictionary["units"]];
      return forms ? (forms.few ?? forms.other) : unit;
    },

    number(value: number) {
      return number.format(value);
    },
  };
}

/** True if the food expires within the next 6 hours (used to highlight it). */
export function expiresSoon(expiry: Date, now: Date): boolean {
  return expiry.getTime() - now.getTime() < 6 * 3_600_000;
}
