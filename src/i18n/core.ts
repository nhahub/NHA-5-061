// Tiny translation helpers (no library): fill {placeholders}, pick plural forms,
// and turn API error codes into text. Safe to import on server and client.
import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";

/** Plural forms. English uses one/other; Arabic also uses zero/two/few/many. */
type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Marks a dictionary entry as plural forms (keeps en and ar typed the same). */
export const p = (forms: Plural): Plural => forms;

/** Values to put into a text's {placeholders}. */
type Vars = Record<string, string | number>;

// Unicode "isolate" marks around inserted values, so an English name inside an
// Arabic sentence (or the reverse) doesn't flip the order of the words around it.
const FSI = "⁨";
const PDI = "⁩";

/** "Hi, {name}" + { name: "Sara" } -> "Hi, Sara" */
export function fmt(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (!(key in vars)) return match;
    const value = String(vars[key]);
    // Plain numbers ("8", "2.5", "1,200") never need isolating.
    return /^[\d.,\s-]+$/.test(value) ? value : `${FSI}${value}${PDI}`;
  });
}

/** Choose the right plural form for `count`, then fill {count} and other values. */
export function plural(locale: Locale, forms: Plural, count: number, vars: Vars = {}): string {
  const rule = new Intl.PluralRules(locale).select(count);
  return fmt(forms[rule] ?? forms.other, { count, ...vars });
}

/** Every error code the app knows (a key of dictionary.errors, like "emailTaken"). */
export type ErrorCode = keyof Dictionary["errors"];

/** True if the value is a known error code (it has a text in the dictionary). */
export function isErrorCode(dict: Dictionary, value: unknown): value is ErrorCode {
  return typeof value === "string" && value in dict.errors;
}

/** The shape of an API error response: { error, code, params?, fields? }. */
export type ApiErrorBody = {
  error?: string;
  code?: string;
  params?: Record<string, string | number>;
  fields?: Record<string, string>;
};

/** Error code (+ params) -> message in the dictionary's language. */
export function translateError(
  dict: Dictionary,
  code: string | undefined,
  params: Record<string, string | number> = {},
): string {
  const template = isErrorCode(dict, code) ? dict.errors[code] : dict.errors.generic;
  const vars: Vars = { ...params };
  // Values that are themselves words get translated too.
  if (typeof params.status === "string") {
    vars.status = dict.status[params.status as keyof Dictionary["status"]] ?? params.status;
  }
  return fmt(template, vars);
}

/** Field name -> translated message, for showing errors under form fields. */
export function translateFields(dict: Dictionary, fields: Record<string, string> = {}) {
  return Object.fromEntries(Object.entries(fields).map(([field, code]) => [field, translateError(dict, code)]));
}
