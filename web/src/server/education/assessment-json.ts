// How a test is read from the database and sent to the screens.
export const ASSESSMENT_WITH_NAMES = { level: true, subject: true } as const;
type Named = { id: number; name: string; nameAm: string | null };
type Row = { id: number; yearId: number; kind: string; title: string; date: Date; maxScore: number; level: Named; subject: Named | null };
const brief = (n: Named | null) => (n ? { id: n.id, name: n.name, name_am: n.nameAm } : null);

export function assessmentJson(a: Row) {
  return { id: a.id, year: a.yearId, level: brief(a.level)!, subject: brief(a.subject), kind: a.kind, title: a.title, date: a.date.toISOString().slice(0, 10), max_score: a.maxScore };
}
