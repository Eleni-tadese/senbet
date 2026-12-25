import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { levelJson } from "@server/education/levels";
import { json } from "@server/http";

// GET /api/levels/  : the levels in use (pre-school classes, grades), in order. For any signed-in person.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const levels = await db.level.findMany({ where: { isActive: true }, orderBy: [{ position: "asc" }, { id: "asc" }] });
  return json(levels.map((level) => levelJson(level)));
}
