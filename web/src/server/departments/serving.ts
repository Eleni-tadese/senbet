// The rules for serving in a department: asking, being accepted or added, and leaving.
// No database code here, so the rules can be tested on their own.

export type Serving = "REQUESTED" | "SERVING" | "DECLINED" | "LEFT";
/** What happens to a person's row: a new status, or an explanation of why not. */
export type Step = { status: Serving; clearLeft?: boolean; setLeft?: boolean } | { error: string };

/** A member asks to serve. `current` is where they stand now (null = never had anything to do with it). */
export function onRequest(current: Serving | null, departmentActive: boolean): Step {
  if (!departmentActive) return { error: "This department is switched off." };
  if (current === "SERVING") return { error: "You already serve in this department." };
  if (current === "REQUESTED") return { error: "You have already asked. Please wait for the answer." };
  return { status: "REQUESTED", clearLeft: true }; // first time, or asking again after a decline or after leaving
}

/** A member takes back a request that has not been answered yet. */
export function onCancel(current: Serving | null): { remove: true } | { error: string } {
  return current === "REQUESTED" ? { remove: true } : { error: "There is no waiting request to cancel." };
}

/** A member stops serving. The row stays, with the leaving date. */
export function onLeave(current: Serving | null): Step {
  return current === "SERVING" ? { status: "LEFT", setLeft: true } : { error: "You do not serve in this department." };
}

/** A leader adds a person directly. */
export function onAdd(current: Serving | null, departmentActive: boolean): Step {
  if (!departmentActive) return { error: "This department is switched off." };
  if (current === "SERVING") return { error: "This person already serves in this department." };
  return { status: "SERVING", clearLeft: true };
}

/** A leader answers a request, or takes a person out of the department. */
export function onDecision(action: unknown, current: Serving | null): Step {
  if (action === "accept") return current === "REQUESTED" ? { status: "SERVING", clearLeft: true } : { error: "This person has no waiting request." };
  if (action === "decline") return current === "REQUESTED" ? { status: "DECLINED" } : { error: "This person has no waiting request." };
  if (action === "remove") return current === "SERVING" ? { status: "LEFT", setLeft: true } : { error: "This person does not serve in this department." };
  return { error: "Choose accept, decline or remove." };
}

/** The note a member writes when asking: one short text, or nothing. */
export function readNote(value: unknown): { note: string | null } | { error: string } {
  const note = String(value ?? "").trim();
  if (note.length > 300) return { error: "The note can have at most 300 characters." };
  return { note: note || null };
}

/** May this person manage the people of this department? Its leader, the system administrator and the chairperson may. */
export function canManage(person: { id: number; roles: string[] }, department: { headId: number | null }): boolean {
  return department.headId === person.id || person.roles.includes("SuperAdmin") || person.roles.includes("Chairperson");
}
