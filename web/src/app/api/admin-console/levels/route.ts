import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { checkLevel, LEVEL_MANAGERS, levelJson } from "@server/education/levels";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/admin-console/levels/  : every level (also the switched-off ones) with how many members are in it.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...LEVEL_MANAGERS);
  if ("response" in gate) return gate.response;
  const levels = await db.level.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }], include: { _count: { select: { members: true } } } });
  return json(levels.map((level) => levelJson(level, level._count.members)));
}

// POST /api/admin-console/levels/  : add a level.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...LEVEL_MANAGERS);
  if ("response" in gate) return gate.response;
  const checked = checkLevel(await readBody(request), true);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const name = checked.changes.name!;
  if (await db.level.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) {
    return fieldErrors({ name: ["A level with this name already exists."] });
  }
  // a new level goes to the end of the list unless a position was given
  const last = await db.level.aggregate({ _max: { position: true } });
  const level = await db.level.create({ data: { ...checked.changes, name, position: checked.changes.position ?? (last._max.position ?? 0) + 1 } });
  return json(levelJson(level, 0), 201);
}
