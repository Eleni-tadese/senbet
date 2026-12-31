import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { EVENT_WITH_NAMES, eventJson, personOf } from "@server/events/event-json";
import { checkEvent, mayManageEvent, EVENT_MANAGERS } from "@server/events/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

async function find(context: Context) {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.event.findUnique({ where: { id }, include: EVENT_WITH_NAMES }) : null;
}
// a draft is hidden from everyone but its maker and the managers: for the others it does not exist
const hidden = (event: { status: string; createdById: number | null }, person: { id: number; roles: string[] }) =>
  event.status === "DRAFT" && !mayManageEvent(person, event) && !person.roles.some((r) => EVENT_MANAGERS.includes(r));

// GET /api/events/<id>/  : one event.
export async function GET(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const person = personOf(gate.user);
  const event = await find(context);
  if (!event || hidden(event, person)) return detail("Event not found.", 404);
  return json(eventJson(event, person));
}

// PATCH /api/events/<id>/  : change it, publish it (status PUBLISHED) or cancel it (status CANCELLED).
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const person = personOf(gate.user);
  const event = await find(context);
  if (!event || hidden(event, person)) return detail("Event not found.", 404);
  if (!mayManageEvent(person, event)) return detail("You can change only the events you made.", 403);
  const checked = checkEvent(await readBody(request), event);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const e = checked.event;
  if (e.departmentId && e.departmentId !== event.departmentId && !(await db.serviceDepartment.findFirst({ where: { id: e.departmentId, isActive: true } }))) {
    return fieldErrors({ department: ["Choose a department that is in use."] });
  }
  const saved = await db.event.update({ where: { id: event.id }, data: e, include: EVENT_WITH_NAMES });
  return json(eventJson(saved, person));
}

// DELETE /api/events/<id>/  : remove a draft that nobody has seen. A published event is cancelled, never removed.
export async function DELETE(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const person = personOf(gate.user);
  const event = await find(context);
  if (!event || hidden(event, person)) return detail("Event not found.", 404);
  if (!mayManageEvent(person, event)) return detail("You can change only the events you made.", 403);
  if (event.status !== "DRAFT") return detail("An event that was published cannot be removed. Cancel it instead.", 409);
  await db.event.delete({ where: { id: event.id } });
  return new Response(null, { status: 204 });
}
