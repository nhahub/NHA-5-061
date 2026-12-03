// Rules for what the auth API accepts (checked with zod before touching the database).
// Enum values are stored as text in SQLite, so the allowed values live here in code.
// Error messages are error codes (keys of dictionary.errors), translated by the pages.
import { z } from "zod";

/** Every kind of account. */
export const ROLES = ["donor", "receiver", "admin"] as const;
/** One role: "donor", "receiver" or "admin". */
export type Role = (typeof ROLES)[number];

/** Roles a person can pick when signing up. Admins are never created from the public form. */
const SIGNUP_ROLES = ["donor", "receiver"] as const;

/** An email address: spaces trimmed and lower-cased, so Sara@X.com and sara@x.com are the same account. */
const email = z
  .string({ error: "emailRequired" })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "emailInvalid" }));

/** Body of POST /api/auth/register (sign up). */
export const registerSchema = z.object({
  name: z.string({ error: "nameRequired" }).trim().min(2, { error: "nameMin" }).max(100, { error: "nameMax" }),
  email,
  password: z.string({ error: "passwordRequired" }).min(8, { error: "passwordMin" }).max(200, { error: "passwordMax" }),
  role: z.enum(SIGNUP_ROLES, { error: "roleInvalid" }),
  phone: z.string().trim().max(30, { error: "phoneMax" }).optional(),
  address: z.string().trim().max(300, { error: "addressMax" }).optional(),
  lat: z.number({ error: "latInvalid" }).min(-90, { error: "latInvalid" }).max(90, { error: "latInvalid" }).optional(),
  lng: z
    .number({ error: "lngInvalid" })
    .min(-180, { error: "lngInvalid" })
    .max(180, { error: "lngInvalid" })
    .optional(),
});

/** Body of POST /api/auth/login. */
export const loginSchema = z.object({
  email,
  password: z.string({ error: "passwordRequired" }).min(1, { error: "passwordRequired" }),
});

/** A 6-digit email code (spaces are ignored, so "123 456" works when pasted). */
const code = z
  .string({ error: "codeFormat" })
  .transform((s) => s.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, { error: "codeFormat" }));

/** Body of POST /api/auth/verify-email: the 6-digit code. */
export const verifyEmailSchema = z.object({ code });

/** Body of POST /api/auth/forgot-password: the email to send the code to. */
export const forgotPasswordSchema = z.object({ email });

/** Body of POST /api/auth/reset-password: email, the code, and the new password. */
export const resetPasswordSchema = z.object({
  email,
  code,
  newPassword: z
    .string({ error: "passwordRequired" })
    .min(8, { error: "passwordMin" })
    .max(200, { error: "passwordMax" }),
});
