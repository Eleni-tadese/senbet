import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { ASSESSMENT_WITH_NAMES, assessmentJson } from "@server/education/assessment-json";
import { certificateJson } from "@server/education/certificates";
import { percentOf } from "@server/education/marks";
import { json } from "@server/http";

// GET /api/marks/mine/  : my own marks of the current school year, newest test first, with my percent.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const year = await db.academicYear.findFirst({ where: { isCurrent: true } });
  // how each of my school years ended, newest first
  const results = (await db.yearResult.findMany({ where: { userId: gate.user.id }, include: { year: true, level: true, nextLevel: true }, orderBy: { year: { year: "desc" } } })).map((r) => ({
    year: r.year.year,
    level: { id: r.level.id, name: r.level.name, name_am: r.level.nameAm },
    percent: r.percent,
    outcome: r.outcome,
    next_level: r.nextLevel ? { id: r.nextLevel.id, name: r.nextLevel.name, name_am: r.nextLevel.nameAm } : null,
  }));
  const certificates = (await db.certificate.findMany({ where: { userId: gate.user.id }, include: { level: true }, orderBy: { issuedOn: "desc" } })).map(certificateJson);
  if (!year) return json({ year: null, percent: null, rows: [], results, certificates });
  const marks = await db.mark.findMany({
    where: { userId: gate.user.id, assessment: { yearId: year.id } },
    include: { assessment: { include: ASSESSMENT_WITH_NAMES } },
    orderBy: [{ assessment: { date: "desc" } }, { id: "desc" }],
  });
  return json({
    year: year.year,
    percent: percentOf(marks.map((m) => ({ score: m.score, maxScore: m.assessment.maxScore }))),
    rows: marks.map((m) => ({ score: m.score, note: m.note, assessment: assessmentJson(m.assessment) })),
    results,
    certificates,
  });
}
