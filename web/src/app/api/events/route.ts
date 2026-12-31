import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { EVENT_WITH_NAMES, eventJson, personOf, visibleTo } from "@server/events/event-json";
import { checkEvent, mayCreateEvents, momentInEthiopia, partsInEthiopia } from "@server/events/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

// GET /api/events/?when=upcoming|past  : the events I may see. Upcoming (the default) = not over yet, soonest first;
// past = over, newest first. Members see published and cancelled events; an organiser also their own drafts.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const person = personOf(gate.user);
  const past = new URL(request.url).searchParams.get("when") === "past";
  const now = new Date();
  // an event with no set end is over when its day (in Ethiopia) is over
  const today = momentInEthiopia(partsInEthiopia(now).day, "00:00");
  const notOver = { OR: [{ endsAt: { gte: now } }, { endsAt: null, startsAt: { gte: today } }] };
  // written out, not as NOT(notOver): the database answers "unknown" for a comparison with an empty end, and would hide those events
  const over = { OR: [{ endsAt: { lt: now } }, { endsAt: null, startsAt: { lt: today } }] };
  const events = await db.event.findMany({
    where: { AND: [visibleTo(person), past ? over : notOver] },
    include: EVENT_WITH_NAMES,
    orderBy: [{ startsAt: past ? "desc" : "asc" }, { id: "asc" }],
    take: 200,
  });
  // which of these I came to, and (for those who manage an event) how many came
  const ids = events.map((e) => e.id);
  const [mine, counts] = await Promise.all([
    db.eventAttendance.findMany({ where: { userId: gate.user.id, present: true, eventId: { in: ids } }, select: { eventId: true } }),
    db.eventAttendance.groupBy({ by: ["eventId"], where: { present: true, eventId: { in: ids } }, _count: { _all: true } }),
  ]);
  const attended = new Set(mine.map((m) => m.eventId));
  const cameTo = new Map(counts.map((c) => [c.eventId, c._count._all]));
  return json({
    can_add: mayCreateEvents(person.roles),
    events: events.map((e) => {
      const out = eventJson(e, person, now);
      return { ...out, i_attended: attended.has(e.id), ...(out.can_edit ? { attendance_taken: cameTo.get(e.id) ?? 0 } : {}) };
    }),
  });
}

// POST /api/events/  { title, date, start_time, kind?, place?, end_date?, end_time?, description?, department?,
//                      is_overnight?, permission_ref?, status? }  : add an event (a draft unless it says published).
export async function POST(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const person = personOf(gate.user);
  if (!mayCreateEvents(person.roles)) return detail("You do not have permission to perform this action.", 403);
  const checked = checkEvent(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const e = checked.event;
  if (e.departmentId && !(await db.serviceDepartment.findFirst({ where: { id: e.departmentId, isActive: true } }))) {
    return fieldErrors({ department: ["Choose a department that is in use."] });
  }
  const made = await db.event.create({ data: { ...e, createdById: gate.user.id }, include: EVENT_WITH_NAMES });
  return json(eventJson(made, person), 201);
}
