// The rules for changing a person's roles and for switching an account off.
// No database code here, so the rules can be tested on their own.

export const SUPER_ADMIN = "SuperAdmin";

/** The names shown for each role. */
export const ROLE_LABELS: Record<string, string> = {
  SuperAdmin: "System administrator",
  Chairperson: "Chairperson",
  Secretary: "Secretary",
  EducationHead: "Education head",
  Teacher: "Teacher",
  HymnLeader: "Hymn leader",
  MemberAffairs: "Member affairs",
  DepartmentHead: "Department head",
  EventOrganizer: "Event organiser",
  CommunicationOfficer: "Communication officer",
  Counselor: "Counsellor",
  Treasurer: "Treasurer",
  Auditor: "Auditor",
  ParishViewer: "Parish council viewer",
};

/** The order roles are listed in. */
export const ROLE_ORDER = Object.keys(ROLE_LABELS);

/**
 * The full list of roles a request asks for.
 * "roles" replaces the whole list; "add_role" / "remove_role" change just one. Null = roles are not being changed.
 */
export function wantedRoles(current: string[], body: Record<string, unknown>, valid: string[]): { roles: string[] | null } | { error: string } {
  let wanted: unknown = body.roles;
  if (wanted === undefined && ("add_role" in body || "remove_role" in body)) {
    const held = new Set(current);
    if (typeof body.add_role === "string" && body.add_role) held.add(body.add_role);
    if (typeof body.remove_role === "string" && body.remove_role) held.delete(body.remove_role);
    wanted = [...held];
  }
  if (wanted === undefined) return { roles: null };
  if (!Array.isArray(wanted) || !wanted.every((name) => typeof name === "string" && valid.includes(name))) {
    return { error: `Must be a list of: ${[...valid].sort().join(", ")}.` };
  }
  return { roles: [...new Set(wanted as string[])].sort() };
}

/** Why this role change is not allowed, or null when it is fine. */
export function roleChangeProblem(change: { isSelf: boolean; current: string[]; next: string[]; otherSuperAdmins: number }): string | null {
  const losesSuperAdmin = change.current.includes(SUPER_ADMIN) && !change.next.includes(SUPER_ADMIN);
  if (losesSuperAdmin && change.isSelf) return "You cannot remove your own Super Admin role.";
  if (losesSuperAdmin && change.otherSuperAdmins === 0) return "At least one Super Admin must remain.";
  return null;
}

/** Why this account cannot be switched off, or null when it is fine. */
export function switchOffProblem(change: { isSelf: boolean; isSuperAdmin: boolean; otherActiveSuperAdmins: number }): string | null {
  if (change.isSelf) return "You cannot deactivate your own account.";
  if (change.isSuperAdmin && change.otherActiveSuperAdmins === 0) return "At least one active Super Admin must remain.";
  return null;
}
