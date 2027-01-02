import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Sending email. The app talks to a mail service over SMTP (the usual way programs send email),
// so any service works: a Gmail account with an "app password", Brevo, and so on.
// The values live in the environment (web/.env on your computer, the project settings on Vercel):
//   SMTP_HOST  the mail service's address, e.g. smtp.gmail.com
//   SMTP_PORT  465 (the default) or 587
//   SMTP_USER  the account that sends
//   SMTP_PASS  its app password (never the normal password of the mailbox)
//   MAIL_FROM  optional: what the reader sees as sender, e.g.  Senbet <school@example.com>
// Tests never send real email: with MAIL_OUTBOX_DIR set, each email is written to a file in that folder instead.

export type Mail = { to: string; subject: string; text: string; html?: string };

/** The test folder for emails. Ignored on Vercel, so a wrong setting can never stop real email there. */
function outboxDir(): string {
  return process.env.VERCEL ? "" : (process.env.MAIL_OUTBOX_DIR ?? "");
}

function smtp() {
  const host = process.env.SMTP_HOST ?? "";
  const user = process.env.SMTP_USER ?? "";
  const pass = process.env.SMTP_PASS ?? "";
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  return { host, port, user, pass, from: process.env.MAIL_FROM || user };
}

/** Can this copy of the app send email at all? */
export function mailIsSetUp(): boolean {
  return Boolean(outboxDir() || smtp());
}

/** Send one email. Throws when it could not be handed to the mail service. */
export async function sendMail(mail: Mail): Promise<void> {
  const dir = outboxDir();
  if (dir) {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(mail), "utf8");
    return;
  }
  const settings = smtp();
  if (!settings) throw new Error("Email is not set up (SMTP_HOST, SMTP_USER, SMTP_PASS).");
  // loaded only when an email really goes out
  const { createTransport } = await import("nodemailer");
  const transport = createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465, // 465 = protected from the first byte; 587 switches protection on right after connecting
    auth: { user: settings.user, pass: settings.pass },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ from: settings.from, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
}

/**
 * The address of this site, for links inside emails.
 * It comes from the settings, never from what the asking browser claims, so nobody can make
 * the app mail a link that points to their own site.
 */
export function siteAddress(request: Request): string {
  const fixed = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  if (fixed) return fixed.replace(/\/+$/, "");
  // on your own computer: the address the app was opened at
  return new URL(request.url).origin;
}
