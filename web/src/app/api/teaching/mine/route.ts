import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { TEACHING_WITH_NAMES } from "@server/education/teacher-role";
import { teachingJson } from "@server/education/teaching";
import { json } from "@server/http";

// GET /api/teaching/mine/  : what I teach in the current school year (an empty list when nothing).
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const rows = await db.teachingAssignment.findMany({
    where: { teacherId: gate.user.id, year: { isCurrent: true } },
    include: TEACHING_WITH_NAMES,
    orderBy: [{ level: { position: "asc" } }, { subject: { position: "asc" } }],
  });
  return json(rows.map(teachingJson));
}
