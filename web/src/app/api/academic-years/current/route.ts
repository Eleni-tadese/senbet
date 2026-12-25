import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { yearJson } from "@server/education/years";
import { json } from "@server/http";

// GET /api/academic-years/current/  : the school year we are in (null when none is set). For any signed-in person.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const year = await db.academicYear.findFirst({ where: { isCurrent: true } });
  return json(year ? yearJson(year) : null);
}
