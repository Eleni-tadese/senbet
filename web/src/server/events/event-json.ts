// How an event is read from the database and sent to the screens.
import { hasStarted, isOver, mayManageEvent, partsInEthiopia, EVENT_MANAGERS, EVENT_MAKERS } from "./rules";
import type { UserWithRoles } from "../auth/users";

export const EVENT_WITH_NAMES = {
  department: { select: { id: true, name: true, nameAm: true } },
  createdBy: { select: { id: true, username: true, firstName: true, middleName: true, lastName: true } },
} as const;

type Named = { id: number; username: string; firstName: string; middleName: string; lastName: string };
type EventRow = {
  id: number; title: string; titleAm: string | null; kind: string; description: string | null; place: string | null;
  startsAt: Date; endsAt: Date | null; isOvernight: boolean; permissionRef: string | null; status: string; createdById: number | null;
  department: { id: number; name: string; nameAm: string | null } | null; createdBy: Named | null;
};

export const personOf = (user: UserWithRoles) => ({ id: user.id, roles: user.roles.map((r) => r.role.name) });

/** Which events this person may see: published and cancelled ones; an organiser also their own drafts; a manager everything. */
export function visibleTo(person: { id: number; roles: string[] }) {
  if (person.roles.some((r) => EVENT_MANAGERS.includes(r))) return {};
  const seen = { status: { in: ["PUBLISHED", "CANCELLED"] as ("PUBLISHED" | "CANCELLED")[] } };
  return person.roles.some((r) => EVENT_MAKERS.includes(r)) ? { OR: [seen, { createdById: person.id }] } : seen;
}

export function eventJson(e: EventRow, person: { id: number; roles: string[] }, now: Date = new Date()) {
  const start = partsInEthiopia(e.startsAt);
  const end = e.endsAt ? partsInEthiopia(e.endsAt) : null;
  const canEdit = mayManageEvent(person, e);
  return {
    id: e.id,
    title: e.title,
    title_am: e.titleAm,
    kind: e.kind,
    description: e.description,
    place: e.place,
    // the day and clock time in Ethiopia, and the exact moments
    date: start.day,
    start_time: start.time,
    end_date: end?.day ?? null,
    end_time: end?.time ?? null,
    starts_at: e.startsAt.toISOString(),
    ends_at: e.endsAt ? e.endsAt.toISOString() : null,
    is_overnight: e.isOvernight,
    status: e.status,
    department: e.department ? { id: e.department.id, name: e.department.name, name_am: e.department.nameAm } : null,
    created_by: e.createdBy ? { id: e.createdBy.id, full_name: [e.createdBy.firstName, e.createdBy.middleName, e.createdBy.lastName].filter(Boolean).join(" ") || e.createdBy.username } : null,
    started: hasStarted(e, now),
    over: isOver(e, now),
    can_edit: canEdit,
    // the permission letter is shown only to those who manage the event
    ...(canEdit ? { permission_ref: e.permissionRef } : {}),
  };
}
