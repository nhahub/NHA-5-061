// Sends email with nodemailer through Gmail SMTP (SMTP_USER + an App Password in SMTP_PASS).
// Not configured in development: the email is printed in the server terminal instead,
// so codes can still be tested. Not configured in production: sending fails loudly.
import nodemailer, { type Transporter } from "nodemailer";

/** One email to send. */
export type Mail = { to: string; subject: string; text: string; html: string };

/** The SMTP connection, made once on first use and then reused. */
let transport: Transporter | null = null;

/** True when .env.local has the Gmail login (SMTP_USER and SMTP_PASS). */
function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** The SMTP connection (Gmail by default, port 465 with TLS). */
function getTransport() {
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465, // 465 = TLS from the start
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transport;
}

/** Send an email (or, in development without SMTP, print it in the terminal). */
export async function sendMail(mail: Mail): Promise<void> {
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured: set SMTP_USER and SMTP_PASS (see .env.example).");
    }
    // Development: show it in the terminal (the code is in the subject and the text).
    console.log(`\n[dev email] to ${mail.to}\n  subject: ${mail.subject}\n${mail.text.replace(/^/gm, "  | ")}\n`);
    return;
  }
  await getTransport().sendMail({
    from: `"${process.env.SMTP_FROM_NAME || "Food Rescue"}" <${process.env.SMTP_USER}>`,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });
}
