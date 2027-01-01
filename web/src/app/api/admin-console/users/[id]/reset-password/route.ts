import { randomInt } from "node:crypto";
import { requireUser, SUPER_ADMIN } from "@server/auth/guard";
import { hashPassword } from "@server/auth/password";
import { db } from "@server/db";
import { detail, json } from "@server/http";

type Context = { params: Promise<{ id: string }> };
// letters and digits that are not mistaken for each other (no 0/O, 1/l/I)
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// POST /api/admin-console/users/<id>/reset-password/  : give a person who forgot their password a new one.
// The administrator tells it to the person, who signs in and changes it. It is shown once and never stored in readable form.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const user = Number.isFinite(id) ? await db.user.findUnique({ where: { id } }) : null;
  if (!user) return detail("User not found.", 404);
  if (!user.isActive) return detail("This account is switched off.", 409);
  const password = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await db.user.update({ where: { id }, data: { password: await hashPassword(password) } });
  return json({ temporary_password: password });
}
