import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { checkSubject, SUBJECT_MANAGERS, subjectJson } from "@server/education/subjects";
import { detail, fieldErrors, json, readBody } from "@server/http";

// PATCH /api/admin-console/subjects/<id>/  : rename, move, switch on or off, or change the levels it is taught in.
// A subject is never deleted: lessons and results will point at it.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request, ...SUBJECT_MANAGERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const existing = Number.isFinite(id) ? await db.subject.findUnique({ where: { id } }) : null;
  if (!existing) return detail("Subject not found.", 404);

  const checked = checkSubject(await readBody(request), false);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { levelIds, ...fields } = checked.changes;
  if (fields.name && (await db.subject.findFirst({ where: { id: { not: id }, name: { equals: fields.name, mode: "insensitive" } } }))) {
    return fieldErrors({ name: ["A subject with this name already exists."] });
  }
  if (levelIds?.length && (await db.level.count({ where: { id: { in: levelIds } } })) !== levelIds.length) return fieldErrors({ levels: ["Choose levels from the list."] });

  const saved = await db.$transaction(async (tx) => {
    if (levelIds) {
      // the list sent is the whole truth: remove the pairs that are not in it, add the new ones
      await tx.levelSubject.deleteMany({ where: { subjectId: id, levelId: { notIn: levelIds } } });
      await tx.levelSubject.createMany({ data: levelIds.map((levelId) => ({ levelId, subjectId: id })), skipDuplicates: true });
    }
    return tx.subject.update({ where: { id }, data: fields, include: { levels: true } });
  });
  return json(subjectJson(saved));
}
