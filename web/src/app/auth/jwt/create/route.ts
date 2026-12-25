import { checkPassword } from "@server/auth/password";
import { makeToken } from "@server/auth/tokens";
import { db } from "@server/db";
import { detail, fieldErrors, json, readBody, text } from "@server/http";

const WRONG = "No active account found with the given credentials";

// POST /auth/jwt/create/  : sign in with email and password, get the two tokens.
export async function POST(request: Request) {
  const body = await readBody(request);
  const login = (text(body, "email") || text(body, "username")).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const errors: Record<string, string[]> = {};
  if (!login) errors.username = ["This field is required."];
  if (!password) errors.password = ["This field is required."];
  if (Object.keys(errors).length) return fieldErrors(errors);

  const user = await db.user.findFirst({ where: { OR: [{ email: login }, { username: login }] } });
  // The same answer for "no such account" and "wrong password", so nobody can find out which emails exist.
  if (!user || !user.isActive || !(await checkPassword(password, user.password))) return detail(WRONG, 401, "no_active_account");

  await db.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });
  return json({ refresh: await makeToken(user.id, "refresh"), access: await makeToken(user.id, "access") });
}
