import { makeToken, readToken } from "@server/auth/tokens";
import { db } from "@server/db";
import { detail, fieldErrors, json, readBody, text } from "@server/http";

// POST /auth/jwt/refresh/  : swap a valid refresh token for a new access token.
export async function POST(request: Request) {
  const refresh = text(await readBody(request), "refresh");
  if (!refresh) return fieldErrors({ refresh: ["This field is required."] });

  const id = await readToken(refresh, "refresh");
  const user = id === null ? null : await db.user.findUnique({ where: { id } });
  if (!user || !user.isActive) return detail("Token is invalid or expired", 401, "token_not_valid");
  return json({ access: await makeToken(user.id, "access") });
}
