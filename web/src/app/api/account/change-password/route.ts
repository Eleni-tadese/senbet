import { requireUser } from "@server/auth/guard";
import { checkPassword, hashPassword, passwordProblems } from "@server/auth/password";
import { db } from "@server/db";
import { fieldErrors, json, readBody } from "@server/http";

// POST /api/account/change-password/  : a signed-in person changes their own password.
// They must type the current one, so somebody who finds an open screen cannot lock the owner out.
export async function POST(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const body = await readBody(request);
  const current = typeof body.current_password === "string" ? body.current_password : "";
  const next = typeof body.new_password === "string" ? body.new_password : "";

  if (!current) return fieldErrors({ current_password: ["This field is required."] });
  if (!next) return fieldErrors({ new_password: ["This field is required."] });
  if (!(await checkPassword(current, gate.user.password))) return fieldErrors({ current_password: ["The current password is not right."] });
  const problems = passwordProblems(next);
  if (next === current) problems.push("The new password must be different from the current one.");
  if (problems.length) return fieldErrors({ new_password: problems });

  await db.user.update({ where: { id: gate.user.id }, data: { password: await hashPassword(next) } });
  return json({ detail: "Your password was changed." });
}
