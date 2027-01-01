import { db } from "../db";

// How a hymn plan is read and sent to the screens.
export const PLAN_WITH_HYMNS = { hymns: { include: { hymn: true }, orderBy: { position: "asc" as const } }, event: { select: { id: true, title: true } } };
type Row = { id: number; title: string; date: Date; note: string | null; status: string; event: { id: number; title: string } | null; hymns: { hymn: { id: number; title: string; lyrics: string; status: string } }[] };
export const planJson = (p: Row) => ({
  id: p.id, title: p.title, date: p.date.toISOString().slice(0, 10), note: p.note, status: p.status, event: p.event,
  // with the words, so a member can study the plan's hymns in one place
  hymns: p.hymns.map((h) => ({ id: h.hymn.id, title: h.hymn.title, lyrics: h.hymn.lyrics })),
});

/** The hymns and the event of a plan must exist; only published hymns go into a plan. */
export async function planProblem(hymnIds: number[], eventId: number | null) {
  if (hymnIds.length) {
    const found = await db.hymn.count({ where: { id: { in: hymnIds }, status: "PUBLISHED" } });
    if (found !== hymnIds.length) return { hymns: ["Only published hymns can be put in a plan."] };
  }
  if (eventId && !(await db.event.findUnique({ where: { id: eventId } }))) return { event: ["Choose an event from the list."] };
  return null;
}

