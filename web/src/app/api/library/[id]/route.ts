import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { libraryJson } from "@server/catalogue/json";
import { checkLibraryItem, LIBRARY_ROLES } from "@server/catalogue/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/library/<id>/  : change an item, or take it out of the list (is_active false). Items are never deleted.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, ...LIBRARY_ROLES);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const item = Number.isFinite(id) ? await db.libraryItem.findUnique({ where: { id } }) : null;
  if (!item) return detail("Library item not found.", 404);
  const checked = checkLibraryItem(await readBody(request), item);
  if ("errors" in checked) return fieldErrors(checked.errors);
  return json(libraryJson(await db.libraryItem.update({ where: { id: item.id }, data: checked.item })));
}
