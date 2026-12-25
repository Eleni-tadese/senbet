import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { checkYear, YEAR_MANAGERS, yearJson } from "@server/education/years";
import { detail, fieldErrors, json, readBody } from "@server/http";

// PATCH /api/admin-console/academic-years/<id>/  : correct the dates, or make this year the current one.
// A year is never deleted: lessons, attendance and results belong to it.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request, ...YEAR_MANAGERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const existing = Number.isFinite(id) ? await db.academicYear.findUnique({ where: { id } }) : null;
  if (!existing) return detail("Academic year not found.", 404);

  const checked = checkYear(await readBody(request), existing);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { year, isCurrent, ...dates } = checked.changes;
  if (year !== undefined && year !== existing.year && (await db.academicYear.findUnique({ where: { year } }))) {
    return fieldErrors({ year: ["This year is already in the list."] });
  }

  const saved = await db.$transaction(async (tx) => {
    // only one year is current: the old current year steps down first
    if (isCurrent) await tx.academicYear.updateMany({ where: { isCurrent: true, id: { not: id } }, data: { isCurrent: false } });
    return tx.academicYear.update({ where: { id }, data: { ...dates, ...(year !== undefined ? { year } : {}), ...(isCurrent ? { isCurrent: true } : {}) } });
  });
  return json(yearJson(saved));
}
