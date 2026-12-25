import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { checkLevel, LEVEL_MANAGERS, levelJson } from "@server/education/levels";
import { detail, fieldErrors, json, readBody } from "@server/http";

// PATCH /api/admin-console/levels/<id>/  : rename a level, move it in the list, or switch it on or off.
// A level is never deleted: members and old records may point at it.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request, ...LEVEL_MANAGERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const level = Number.isFinite(id) ? await db.level.findUnique({ where: { id } }) : null;
  if (!level) return detail("Level not found.", 404);

  const checked = checkLevel(await readBody(request), false);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { name } = checked.changes;
  if (name && (await db.level.findFirst({ where: { id: { not: id }, name: { equals: name, mode: "insensitive" } } }))) {
    return fieldErrors({ name: ["A level with this name already exists."] });
  }
  const saved = await db.level.update({ where: { id }, data: checked.changes, include: { _count: { select: { members: true } } } });
  return json(levelJson(saved, saved._count.members));
}
