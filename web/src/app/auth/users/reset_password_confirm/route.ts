import { hashPassword, passwordProblems } from "@server/auth/password";
import { readUid, resetTokenIsGood } from "@server/auth/reset-link";
import { db } from "@server/db";
import { fieldErrors, readBody, text } from "@server/http";

const BAD_LINK = "This link is wrong, was already used, or is too old. Ask for a new one.";

// POST /auth/users/reset_password_confirm/  { uid, token, new_password }  : the link from the email, and the new password.
export async function POST(request: Request) {
  const body = await readBody(request);
  const id = readUid(text(body, "uid"));
  const token = text(body, "token");
  const password = typeof body.new_password === "string" ? body.new_password : "";

  const user = id ? await db.user.findUnique({ where: { id } }) : null;
  // one answer for every kind of bad link, so a guess teaches nothing
  if (!user || !user.isActive || !resetTokenIsGood(token, user.id, user.password)) return fieldErrors({ token: [BAD_LINK] });
  if (!password) return fieldErrors({ new_password: ["This field is required."] });
  const problems = passwordProblems(password);
  if (problems.length) return fieldErrors({ new_password: problems });

  // the new hash also ends this link: its signature was made with the old hash
  await db.user.update({ where: { id: user.id }, data: { password: await hashPassword(password) } });
  return new Response(null, { status: 204 });
}
