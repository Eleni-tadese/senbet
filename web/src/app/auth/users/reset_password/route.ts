import { after } from "next/server";
import { makeResetToken, makeUid, mayMailAgain, RESET_WAIT_SECONDS } from "@server/auth/reset-link";
import { db } from "@server/db";
import { detail, fieldErrors, readBody, text } from "@server/http";
import { resetMail } from "@server/mail/reset-mail";
import { mailIsSetUp, sendMail, siteAddress } from "@server/mail/send";

const SCHOOL = "Senbet";

// GET /auth/users/reset_password/  : can this site send the link at all? (the page shows the office way when it cannot)
// and how long the person waits before asking again
export async function GET() {
  return Response.json({ available: mailIsSetUp(), wait_seconds: RESET_WAIT_SECONDS });
}

// POST /auth/users/reset_password/  { email, language? }  : "I forgot my password".
// The answer is the same whether the email has an account or not, so nobody can find out which emails exist.
// The email itself is sent after the answer, so the waiting time does not tell either.
export async function POST(request: Request) {
  if (!mailIsSetUp()) return detail("Sending email is not set up. Ask the Sunday school office for a new password.", 503, "mail_not_set_up");
  const body = await readBody(request);
  const email = text(body, "email").toLowerCase();
  if (!email) return fieldErrors({ email: ["This field is required."] });
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fieldErrors({ email: ["Enter a valid email address."] });
  const language = ["en", "am", "om"].includes(text(body, "language")) ? text(body, "language") : "en";
  const site = siteAddress(request);

  after(async () => {
    try {
      const user = await db.user.findUnique({ where: { email } });
      // no account, a switched-off account, or an email went out a moment ago: nothing is sent
      if (!user || !user.isActive || !mayMailAgain(user.resetMailAt)) return;
      // write down "an email went out now" only if nobody else did in the same moment (two quick clicks give one email)
      const claimed = await db.user.updateMany({ where: { id: user.id, resetMailAt: user.resetMailAt }, data: { resetMailAt: new Date() } });
      if (claimed.count !== 1) return;
      const link = `${site}/password-reset/confirm/${makeUid(user.id)}/${makeResetToken(user.id, user.password)}`;
      await sendMail({ to: user.email, ...resetMail({ name: user.firstName, link, language, school: SCHOOL }) });
    } catch (error) {
      // never the link or the address in the log: only that it failed, and why
      console.error("The reset email could not be sent:", error instanceof Error ? error.message : "unknown reason");
    }
  });
  return new Response(null, { status: 204 });
}
