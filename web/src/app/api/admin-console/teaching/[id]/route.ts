import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { TEACHING_MANAGERS } from "@server/education/teaching";
import { detail } from "@server/http";

// DELETE /api/admin-console/teaching/<id>/  : take an assignment away.
// (An assignment is a plan, not a record: the lessons a teacher gave keep the teacher's name themselves.)
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request, ...TEACHING_MANAGERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const existing = Number.isFinite(id) ? await db.teachingAssignment.findUnique({ where: { id } }) : null;
  if (!existing) return detail("Assignment not found.", 404);
  // the person keeps the Teacher role: they can be given another grade later
  await db.teachingAssignment.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
