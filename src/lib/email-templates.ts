// The code emails, in the user's language (Arabic right-to-left). Simple table layout with
// inline styles, because email apps ignore most CSS. Every text comes from the dictionaries.
import { fmt } from "@/i18n/core";
import { type Locale, dirOf } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { Mail } from "@/lib/mailer";

/** Make text safe to put inside HTML (a name like <b> shows as text, not as markup). */
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The verify / reset code email: subject, plain text and HTML, in the given language. */
export function codeEmail(opts: {
  locale: Locale;
  purpose: "verify" | "reset";
  to: string;
  name: string;
  code: string;
}): Mail {
  const t = getDictionary(opts.locale);
  const e = t.email;
  const dir = dirOf(opts.locale);
  const align = dir === "rtl" ? "right" : "left";
  const subject = fmt(opts.purpose === "verify" ? e.verifySubject : e.resetSubject, { code: opts.code });
  const intro = opts.purpose === "verify" ? e.verifyIntro : e.resetIntro;
  const greeting = fmt(e.greeting, { name: opts.name });
  const font =
    opts.locale === "ar" ? "Tahoma, 'Segoe UI', Arial, sans-serif" : "'Segoe UI', Helvetica, Arial, sans-serif";

  const text = [greeting, "", intro, "", opts.code, "", e.expires, e.ignore, "", e.footer].join("\n");

  const html = `<!DOCTYPE html>
<html lang="${opts.locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f9faf5;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9faf5;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;font-family:${font};color:#1a1c19;">
        <tr><td style="background:#012d1d;padding:22px 28px;text-align:${align};">
          <span style="display:inline-block;width:28px;height:28px;border-radius:8px;background:#fdac6a;vertical-align:middle;"></span>
          <span style="color:#ffffff;font-size:18px;font-weight:700;vertical-align:middle;margin-${align === "left" ? "left" : "right"}:10px;">${escapeHtml(t.common.brand)}</span>
        </td></tr>
        <tr><td style="padding:28px;text-align:${align};">
          <p style="margin:0 0 12px;font-size:16px;">${escapeHtml(greeting)}</p>
          <p style="margin:0 0 20px;font-size:15px;color:#414844;line-height:1.6;">${escapeHtml(intro)}</p>
          <p dir="ltr" style="margin:0 0 20px;text-align:center;font-family:'Courier New',monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#012d1d;background:#c6f0da;border-radius:14px;padding:16px 8px;">${opts.code}</p>
          <p style="margin:0 0 8px;font-size:14px;color:#414844;line-height:1.6;">${escapeHtml(e.expires)}</p>
          <p style="margin:0;font-size:13px;color:#717973;line-height:1.6;">${escapeHtml(e.ignore)}</p>
        </td></tr>
        <tr><td style="background:#f3f4ef;padding:16px 28px;font-size:12px;color:#717973;text-align:${align};">${escapeHtml(e.footer)}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { to: opts.to, subject, text, html };
}
