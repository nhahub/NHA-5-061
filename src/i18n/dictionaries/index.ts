// Pick the dictionary for a language. Both are small, so they're imported directly.
import type { Locale } from "../config";
import ar from "./ar";
import en, { type Dictionary } from "./en";

const dictionaries: Record<Locale, Dictionary> = { en, ar };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };
