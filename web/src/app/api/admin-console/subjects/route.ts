import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { checkSubject, SUBJECT_MANAGERS, subjectJson } from "@server/education/subjects";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/admin-console/subjects/  : every subject, also the switched-off ones, with the levels it is taught in.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...SUBJECT_MANAGERS);
  if ("response" in gate) return gate.response;
  const subjects = await db.subject.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }], include: { levels: true } });
  return json(subjects.map(subjectJson));
}

// POST /api/admin-console/subjects/  : add a subject, with the levels it is taught in.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...SUBJECT_MANAGERS);
  if ("response" in gate) return gate.response;
  const checked = checkSubject(await readBody(request), true);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { levelIds, ...fields } = checked.changes;
  const name = fields.name!;
  if (await db.subject.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) return fieldErrors({ name: ["A subject with this name already exists."] });
  if (levelIds?.length && (await db.level.count({ where: { id: { in: levelIds } } })) !== levelIds.length) return fieldErrors({ levels: ["Choose levels from the list."] });

  const last = await db.subject.aggregate({ _max: { position: true } });
  const made = await db.subject.create({
    data: { ...fields, name, position: fields.position ?? (last._max.position ?? 0) + 1, levels: { create: (levelIds ?? []).map((levelId) => ({ levelId })) } },
    include: { levels: true },
  });
  return json(subjectJson(made), 201);
}
