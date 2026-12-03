// Shared helpers for API routes: one error type and one place that turns errors into
// JSON like { "error": "...", "code": "emailTaken", "params": {...}, "fields": {...} }.
// `code` (and each value in `fields`) is a key of dictionary.errors, so pages can show
// the message in the visitor's language. `error` is the English text, for other API users.
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { z } from "zod";
import { type ErrorCode, isErrorCode, translateError } from "@/i18n/core";
import en from "@/i18n/dictionaries/en";

/** Field name -> error code for that field (used by forms). */
type FieldErrors = Record<string, ErrorCode>;
/** Values for the error text's {placeholders}, e.g. { status: "reserved" }. */
type Params = Record<string, string | number>;

/**
 * An error an API route can throw on purpose: `throw new ApiError(404, "notFound")`.
 * handle() turns it into a JSON response with this HTTP status and error code.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    public params?: Params,
    public fields?: FieldErrors,
  ) {
    super(translateError(en, code, params));
  }
}

/** Validate a value with a zod schema. Throws a 400 ApiError listing every invalid field. */
export function validate<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  // Our zod rules use error codes as their messages; anything else becomes "invalidValue".
  const toCode = (message: string): ErrorCode => (isErrorCode(en, message) ? message : "invalidValue");

  const fields: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] ??= toCode(issue.message);
  }
  throw new ApiError(400, toCode(result.error.issues[0].message), undefined, fields);
}

/** Parse a JSON request body with a zod schema. Throws a 400 ApiError if invalid. */
export async function parseBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "invalidJson");
  }
  return validate(schema, body);
}

/** Parse URL query params (?a=1&b=2) with a zod schema. Empty values are ignored. */
export function parseQuery<T extends z.ZodType>(request: Request, schema: T): z.infer<T> {
  const params: Record<string, string> = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (value.trim() !== "") params[key] = value;
  }
  return validate(schema, params);
}

/** Turn a "[id]" route segment into a positive integer, or throw 404. */
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(404, "notFound");
  return id;
}

/**
 * Wrap a route handler so any ApiError becomes a JSON error response,
 * and any unexpected error becomes a generic 500 (details only in the server log).
 */
export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      // Let Next.js handle its own internal signals (e.g. cookies() during build-time prerendering).
      unstable_rethrow(error);
      if (error instanceof ApiError) {
        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
            ...(error.params ? { params: error.params } : {}),
            ...(error.fields ? { fields: error.fields } : {}),
          },
          { status: error.status },
        );
      }
      console.error(error);
      return NextResponse.json({ error: en.errors.generic, code: "generic" }, { status: 500 });
    }
  };
}
