import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { subjectJson } from "@server/education/subjects";
import { json } from "@server/http";

// GET /api/subjects/?level=<id>  : the subjects in use, in order; with ?level only those taught in that level.
// For any signed-in person.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const level = Number.parseInt(new URL(request.url).searchParams.get("level") ?? "", 10);
  const subjects = await db.subject.findMany({
    where: { isActive: true, ...(Number.isFinite(level) ? { levels: { some: { levelId: level } } } : {}) },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    include: { levels: true },
  });
  return json(subjects.map(subjectJson));
}
