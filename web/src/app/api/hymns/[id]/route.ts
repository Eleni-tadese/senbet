import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { hymnJson } from "@server/catalogue/json";
import { checkHymn, HYMN_ROLES } from "@server/catalogue/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };
const find = async (context: Context) => {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.hymn.findUnique({ where: { id } }) : null;
};

// PATCH /api/hymns/<id>/  : change a hymn, publish it (status PUBLISHED) or take it back to a draft.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, ...HYMN_ROLES);
  if ("response" in gate) return gate.response;
  const hymn = await find(context);
  if (!hymn) return detail("Hymn not found.", 404);
  const checked = checkHymn(await readBody(request), hymn);
  if ("errors" in checked) return fieldErrors(checked.errors);
  if (checked.hymn.title.toLowerCase() !== hymn.title.toLowerCase() && (await db.hymn.findFirst({ where: { id: { not: hymn.id }, title: { equals: checked.hymn.title, mode: "insensitive" } } }))) {
    return fieldErrors({ title: ["A hymn with this name already exists."] });
  }
  return json(hymnJson(await db.hymn.update({ where: { id: hymn.id }, data: checked.hymn })));
}

// DELETE /api/hymns/<id>/  : remove a draft. A published hymn is taken back to a draft first.
export async function DELETE(request: Request, context: Context) {
  const gate = await requireUser(request, ...HYMN_ROLES);
  if ("response" in gate) return gate.response;
  const hymn = await find(context);
  if (!hymn) return detail("Hymn not found.", 404);
  if (hymn.status !== "DRAFT") return detail("A published hymn cannot be removed. Take it back to a draft first.", 409);
  await db.hymn.delete({ where: { id: hymn.id } });
  return new Response(null, { status: 204 });
}
