import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { levelBrief } from "@server/education/levels";
import { EVENT_WITH_NAMES, eventJson, personOf } from "@server/events/event-json";
import { checkPresence, eventAttendanceProblem, mayManageEvent } from "@server/events/rules";
import { detail, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };
const fullName = (u: { firstName: string; middleName: string; lastName: string; username: string }) =>
  [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;

/** The event, if this person manages it (a manager, or the organiser who made it). */
async function open(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return { response: gate.response };
  const id = Number.parseInt((await context.params).id, 10);
  const event = Number.isFinite(id) ? await db.event.findUnique({ where: { id }, include: EVENT_WITH_NAMES }) : null;
  const person = personOf(gate.user);
  if (!event || (event.status === "DRAFT" && !mayManageEvent(person, event))) return { response: detail("Event not found.", 404) };
  if (!mayManageEvent(person, event)) return { response: detail("Only the organiser of this event takes its attendance.", 403) };
  return { event, person, user: gate.user };
}

/** Every active member, by name, with whether they came. Someone already written down stays on the list. */
async function listFor(eventId: number) {
  const [members, written] = await Promise.all([
    db.user.findMany({ where: { isActive: true, NOT: { profile: { is: { status: "LEFT" } } } }, include: { profile: { include: { level: true } } } }),
    db.eventAttendance.findMany({ where: { eventId }, include: { user: { include: { profile: { include: { level: true } } } } } }),
  ]);
  const people = new Map(members.map((u) => [u.id, u]));
  written.forEach((row) => people.set(row.userId, row.user));
  const came = new Set(written.filter((row) => row.present).map((row) => row.userId));
  return [...people.values()]
    .sort((a, b) => fullName(a).localeCompare(fullName(b)))
    .map((u) => ({ user: { id: u.id, full_name: fullName(u), gender: u.gender, level: levelBrief(u.profile?.level) }, present: came.has(u.id) }));
}

// GET /api/events/<id>/attendance/  : the members, with who came so far.
export async function GET(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const rows = await listFor(opened.event.id);
  return json({ event: eventJson(opened.event, opened.person), locked: eventAttendanceProblem(opened.event), present: rows.filter((r) => r.present).length, rows });
}

// PUT /api/events/<id>/attendance/  { entries: [{ user, present }] }  : write down or correct who came.
// Only the people in the list change; a wrong tick is corrected with present false, never deleted.
export async function PUT(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const { event, user } = opened;
  const problem = eventAttendanceProblem(event);
  if (problem) return detail(problem, 400);
  const allowed = new Set((await listFor(event.id)).map((r) => r.user.id));
  const checked = checkPresence((await readBody(request)).entries, allowed);
  if ("error" in checked) return detail(checked.error, 400);

  const before = new Set((await db.eventAttendance.findMany({ where: { eventId: event.id }, select: { userId: true } })).map((r) => r.userId));
  await db.$transaction(async (tx) => {
    for (const entry of checked.entries) {
      // someone never written down and not present needs no row
      if (!entry.present && !before.has(entry.userId)) continue;
      await tx.eventAttendance.upsert({
        where: { eventId_userId: { eventId: event.id, userId: entry.userId } },
        update: { present: entry.present, recordedById: user.id },
        create: { eventId: event.id, userId: entry.userId, present: entry.present, recordedById: user.id },
      });
    }
  });
  const rows = await listFor(event.id);
  return json({ event: eventJson(event, opened.person), locked: null, present: rows.filter((r) => r.present).length, rows });
}
