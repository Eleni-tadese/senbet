import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { checkYear, YEAR_MANAGERS, yearJson } from "@server/education/years";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/admin-console/academic-years/  : every school year, newest first.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...YEAR_MANAGERS);
  if ("response" in gate) return gate.response;
  const years = await db.academicYear.findMany({ orderBy: { year: "desc" } });
  return json(years.map(yearJson));
}

// POST /api/admin-console/academic-years/  : add a school year. The very first year becomes the current one.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...YEAR_MANAGERS);
  if ("response" in gate) return gate.response;
  const checked = checkYear(await readBody(request));
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { year, startDate, endDate, isCurrent } = checked.changes;
  if (await db.academicYear.findUnique({ where: { year: year! } })) return fieldErrors({ year: ["This year is already in the list."] });

  const made = await db.$transaction(async (tx) => {
    const makeCurrent = isCurrent || (await tx.academicYear.count()) === 0;
    if (makeCurrent) await tx.academicYear.updateMany({ where: { isCurrent: true }, data: { isCurrent: false } });
    return tx.academicYear.create({ data: { year: year!, startDate: startDate!, endDate: endDate!, isCurrent: makeCurrent } });
  });
  return json(yearJson(made), 201);
}
