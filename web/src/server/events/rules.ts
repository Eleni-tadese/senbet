// The rules for an event. No database code here, so the rules can be tested on their own.

export const EVENT_KINDS = ["FEAST", "TRIP", "CONFERENCE", "TRAINING", "ANNUAL_DAY", "ASSEMBLY", "HYMN_PRACTICE", "OTHER"] as const;
export type EventKindName = (typeof EVENT_KINDS)[number];
export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;
export type EventStatusName = (typeof EVENT_STATUSES)[number];

/** The roles that manage every event. */
export const EVENT_MANAGERS = ["SuperAdmin", "Chairperson"];
/** An event organiser makes events and manages only their own. */
export const EVENT_ORGANIZER = "EventOrganizer";
/** The hymn leader does the same for the hymn department's practice sessions and programmes. */
export const EVENT_MAKERS = [EVENT_ORGANIZER, "HymnLeader"];

export const mayCreateEvents = (roles: string[]) => roles.some((r) => EVENT_MANAGERS.includes(r) || EVENT_MAKERS.includes(r));

/** May this person change this event? A manager always; an organiser only the events they made. */
export function mayManageEvent(person: { id: number; roles: string[] }, event: { createdById: number | null }): boolean {
  if (person.roles.some((r) => EVENT_MANAGERS.includes(r))) return true;
  return person.roles.some((r) => EVENT_MAKERS.includes(r)) && event.createdById === person.id;
}

// ---- days and clock times, as people in Ethiopia read them (UTC+3, no summer time)
const HOURS = 3;
const realDay = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;
const realTime = (v: unknown) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** The moment of a day and clock time in Ethiopia. */
export const momentInEthiopia = (day: string, time: string) => new Date(`${day}T${time}:00+0${HOURS}:00`);
/** A moment as the day ("2027-01-19") and clock time ("08:30") in Ethiopia. */
export function partsInEthiopia(moment: Date) {
  const local = new Date(moment.getTime() + HOURS * 3600 * 1000).toISOString();
  return { day: local.slice(0, 10), time: local.slice(11, 16) };
}

export type EventFields = {
  title: string; titleAm: string | null; kind: EventKindName; description: string | null; place: string | null;
  startsAt: Date; endsAt: Date | null; departmentId: number | null; isOvernight: boolean; permissionRef: string | null; status: EventStatusName;
};

const empty = (v: unknown) => v === null || v === undefined || v === "";
const words = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Check what was sent for a new event or a change, and give the event as it will be.
 * Only the fields that were sent change; `existing` is the event before the change (null for a new one).
 */
export function checkEvent(sent: Record<string, unknown>, existing: EventFields | null): { event: EventFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  const was = existing ? partsInEthiopia(existing.startsAt) : null;
  const wasEnd = existing?.endsAt ? partsInEthiopia(existing.endsAt) : null;

  // ---- title, kind, text fields
  let title = existing?.title ?? "";
  if ("title" in sent || !existing) {
    title = words(sent.title);
    if (!title) errors.title = ["Give the event a name."];
    else if (title.length > 200) errors.title = ["The name is too long (200 characters at most)."];
  }
  const short = (key: string, old: string | null, max: number) => {
    if (!(key in sent)) return old;
    const value = words(sent[key]);
    if (value.length > max) errors[key] = [`Too long (${max} characters at most).`];
    return value || null;
  };
  const titleAm = short("title_am", existing?.titleAm ?? null, 200);
  const place = short("place", existing?.place ?? null, 200);
  const permissionRef = short("permission_ref", existing?.permissionRef ?? null, 100);
  const description = short("description", existing?.description ?? null, 5000);

  let kind: EventKindName = existing?.kind ?? "OTHER";
  if ("kind" in sent && !empty(sent.kind)) {
    const k = words(sent.kind).toUpperCase();
    if ((EVENT_KINDS as readonly string[]).includes(k)) kind = k as EventKindName;
    else errors.kind = ["Choose a kind from the list."];
  }

  let departmentId = existing?.departmentId ?? null;
  if ("department" in sent) {
    if (empty(sent.department)) departmentId = null;
    else if (Number.isInteger(Number(sent.department)) && Number(sent.department) > 0) departmentId = Number(sent.department);
    else errors.department = ["Choose a department from the list, or leave it empty."];
  }

  // ---- when it starts
  let startDay = was?.day ?? "";
  let startTime = was?.time ?? "";
  if ("date" in sent || !existing) {
    if (realDay(sent.date)) startDay = sent.date as string;
    else errors.date = ["Choose the day of the event."];
  }
  if ("start_time" in sent || !existing) {
    if (realTime(sent.start_time)) startTime = sent.start_time as string;
    else errors.start_time = ["Enter the time it starts, like 08:30."];
  }

  // ---- when it ends (optional). A day without a time ends at the end of that day; a time without a day is the same day.
  let endDay = wasEnd?.day ?? "";
  let endTime = wasEnd?.time ?? "";
  if ("end_date" in sent) {
    if (empty(sent.end_date)) endDay = "";
    else if (realDay(sent.end_date)) endDay = sent.end_date as string;
    else errors.end_date = ["Enter a real day, or leave it empty."];
  }
  if ("end_time" in sent) {
    if (empty(sent.end_time)) endTime = "";
    else if (realTime(sent.end_time)) endTime = sent.end_time as string;
    else errors.end_time = ["Enter the time it ends, like 12:00, or leave it empty."];
  }

  let isOvernight = existing?.isOvernight ?? false;
  if ("is_overnight" in sent) isOvernight = sent.is_overnight === true || sent.is_overnight === "true";

  let status: EventStatusName = existing?.status ?? "DRAFT";
  if ("status" in sent && !empty(sent.status)) {
    const s = words(sent.status).toUpperCase();
    if ((EVENT_STATUSES as readonly string[]).includes(s)) status = s as EventStatusName;
    else errors.status = ["Choose draft, published or cancelled."];
  }
  if (Object.keys(errors).length) return { errors };

  const startsAt = momentInEthiopia(startDay, startTime);
  let endsAt: Date | null = null;
  if (endDay || endTime) {
    endsAt = momentInEthiopia(endDay || startDay, endTime || "23:59");
    if (endsAt.getTime() <= startsAt.getTime()) return { errors: { end_time: ["The end must be after the start."] } };
    // an event that ends on a later day is an overnight event, whether the box was ticked or not
    if ((endDay || startDay) > startDay) isOvernight = true;
  }

  // ---- the rule of the church: an overnight programme needs the parish council's written permission
  if (status === "PUBLISHED" && isOvernight && !permissionRef) {
    return { errors: { permission_ref: ["An overnight event needs the parish council's written permission. Enter the reference of the letter before publishing."] } };
  }
  // a published or cancelled event does not go back to a draft: members have already seen it
  if (existing && existing.status !== "DRAFT" && status === "DRAFT") return { errors: { status: ["An event that was published cannot go back to a draft. Cancel it instead."] } };

  return { event: { title, titleAm, kind, description, place, startsAt, endsAt, departmentId, isOvernight, permissionRef, status } };
}

/** Has the event started? Nobody takes attendance, and nobody is counted, before this. */
export const hasStarted = (event: { startsAt: Date }, now: Date = new Date()) => event.startsAt.getTime() <= now.getTime();
/** Is it over? With no set end, an event is over at the end of its day in Ethiopia. */
export function isOver(event: { startsAt: Date; endsAt: Date | null }, now: Date = new Date()): boolean {
  const end = event.endsAt ?? momentInEthiopia(partsInEthiopia(event.startsAt).day, "23:59");
  return end.getTime() < now.getTime();
}

// ---- attendance at an event

/**
 * Why attendance cannot be taken for this event, or null when it can.
 * Nobody, not even an administrator, takes attendance for something that has not started.
 */
export function eventAttendanceProblem(event: { startsAt: Date; status: string }, now: Date = new Date()): string | null {
  if (event.status === "DRAFT") return "Publish the event first.";
  if (event.status === "CANCELLED") return "This event was cancelled, so it has no attendance.";
  if (!hasStarted(event, now)) return "Attendance cannot be taken before the event starts.";
  return null;
}

/** Check the list that was sent: [{ user, present }], each person once, each a member on the list. */
export function checkPresence(sent: unknown, allowed: Set<number>): { entries: { userId: number; present: boolean }[] } | { error: string } {
  if (!Array.isArray(sent) || sent.length === 0) return { error: "Send the list of members with who came." };
  const entries: { userId: number; present: boolean }[] = [];
  const seen = new Set<number>();
  for (const item of sent) {
    const row = (item ?? {}) as Record<string, unknown>;
    const userId = Number(row.user);
    if (!Number.isInteger(userId) || !allowed.has(userId)) return { error: "The list has a person who is not a member." };
    if (seen.has(userId)) return { error: "The list has the same person twice." };
    if (typeof row.present !== "boolean") return { error: "Say for each person whether they came (true or false)." };
    seen.add(userId);
    entries.push({ userId, present: row.present });
  }
  return { entries };
}
