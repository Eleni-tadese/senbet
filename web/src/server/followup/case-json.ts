// How a follow-up case is read from the database and sent to the screens.
import { levelBrief } from "../education/levels";

const NAME = { id: true, username: true, firstName: true, middleName: true, lastName: true } as const;

/** Everything a case screen needs, read together with the case. */
export const CASE_WITH_PEOPLE = {
  user: { include: { profile: { include: { level: true } } } },
  assignedTo: { select: NAME },
  openedBy: { select: NAME },
  closedBy: { select: NAME },
  actions: { include: { recordedBy: { select: NAME } }, orderBy: [{ date: "desc" as const }, { id: "desc" as const }] },
};

type Named = { id: number; username: string; firstName: string; middleName: string; lastName: string };
export const fullName = (u: Named) => [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;
const brief = (u: Named | null) => (u ? { id: u.id, full_name: fullName(u) } : null);
const day = (d: Date) => d.toISOString().slice(0, 10);

type Level = { id: number; name: string; nameAm: string | null };
type Profile = { phone: string | null; guardianName: string | null; guardianPhone: string | null; status: string; level: Level | null };
type Action = { id: number; kind: string; date: Date; reached: boolean; note: string | null; recordedBy: Named | null };
type Case = {
  id: number; status: string; reason: string; openedAt: Date; closedAt: Date | null; closingNote: string | null;
  user: Named & { gender: string | null; profile: Profile | null };
  assignedTo: Named | null; openedBy: Named | null; closedBy: Named | null; actions: Action[];
};

/** A case as the screens get it. The tries themselves are sent only when asked (the page of one case). */
export function caseJson(c: Case, withActions = false) {
  return {
    id: c.id,
    status: c.status,
    reason: c.reason,
    opened_at: c.openedAt.toISOString(),
    closed_at: c.closedAt ? c.closedAt.toISOString() : null,
    closing_note: c.closingNote,
    member: {
      id: c.user.id,
      full_name: fullName(c.user),
      gender: c.user.gender,
      phone: c.user.profile?.phone ?? null,
      level: levelBrief(c.user.profile?.level),
      guardian_name: c.user.profile?.guardianName ?? null,
      guardian_phone: c.user.profile?.guardianPhone ?? null,
      status: c.user.profile?.status ?? "LEARNER",
    },
    assigned_to: brief(c.assignedTo),
    opened_by: brief(c.openedBy),
    closed_by: brief(c.closedBy),
    tries: c.actions.length,
    reached: c.actions.filter((a) => a.reached).length,
    last_action: c.actions[0] ? day(c.actions[0].date) : null,
    ...(withActions
      ? { actions: c.actions.map((a) => ({ id: a.id, kind: a.kind, date: day(a.date), reached: a.reached, note: a.note, recorded_by: brief(a.recordedBy) })) }
      : {}),
  };
}
