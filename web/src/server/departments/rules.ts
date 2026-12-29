// The rules for a service department (ክፍል). No database code here, so the rules can be tested on their own.
import { cardUrl } from "../files/storage.ts";

/** The roles that may manage the list of service departments. */
export const DEPARTMENT_MANAGERS = ["SuperAdmin", "Chairperson"];
/** The role a person holds while they lead at least one department. */
export const DEPARTMENT_HEAD = "DepartmentHead";

export type DepartmentChanges = {
  name?: string;
  nameAm?: string | null;
  summary?: string | null;
  description?: string | null;
  position?: number;
  isActive?: boolean;
  /** a user id, or null for "nobody leads it" */
  headId?: number | null;
};

const TEXTS: [string, "nameAm" | "summary" | "description", number][] = [
  ["name_am", "nameAm", 100],
  ["summary", "summary", 200],
  ["description", "description", 5000],
];

/**
 * Check what was sent for a new department or a change. Only fields that were sent are looked at.
 * For a new department the name is required.
 */
export function checkDepartment(sent: Record<string, unknown>, isNew: boolean): { changes: DepartmentChanges } | { errors: Record<string, string[]> } {
  const changes: DepartmentChanges = {};
  const errors: Record<string, string[]> = {};
  const oneLine = (value: unknown) => String(value ?? "").split(/\s+/).filter(Boolean).join(" ");

  if ("name" in sent || isNew) {
    const name = oneLine(sent.name);
    if (!name) errors.name = ["Give the department a name."];
    else if (name.length > 100) errors.name = ["The name can have at most 100 characters."];
    else changes.name = name;
  }
  for (const [field, key, max] of TEXTS) {
    if (!(field in sent)) continue;
    // a description may have several lines; the other texts are one line
    const value = key === "description" ? String(sent[field] ?? "").trim() : oneLine(sent[field]);
    if (value.length > max) errors[field] = [`This text can have at most ${max} characters.`];
    else changes[key] = value || null;
  }
  if ("position" in sent) {
    const position = Number(sent.position);
    if (Number.isInteger(position) && position >= 0 && position <= 10000) changes.position = position;
    else errors.position = ["Must be a whole number from 0 to 10000."];
  }
  if ("is_active" in sent) {
    if (typeof sent.is_active === "boolean") changes.isActive = sent.is_active;
    else errors.is_active = ["Must be true or false."];
  }
  if ("head" in sent) {
    if (sent.head === null || sent.head === "") changes.headId = null;
    else if (Number.isInteger(Number(sent.head)) && Number(sent.head) > 0) changes.headId = Number(sent.head);
    else errors.head = ["Choose a person from the list."];
  }
  return Object.keys(errors).length ? { errors } : { changes };
}

type Person = { id: number; firstName: string; middleName: string; lastName: string; username: string };
const personName = (p: Person) => [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ") || p.username;

/** A department as the screens receive it. Only the head's name is given, never contact details. */
export function departmentJson(
  d: { id: number; name: string; nameAm: string | null; summary: string | null; description: string | null; position: number; isActive: boolean; photoUrl?: string | null; head?: Person | null },
  members?: number,
) {
  return {
    id: d.id,
    name: d.name,
    name_am: d.nameAm,
    summary: d.summary,
    description: d.description,
    position: d.position,
    is_active: d.isActive,
    photo: cardUrl(d.photoUrl ?? null), // a card-sized version
    head: d.head ? { id: d.head.id, full_name: personName(d.head) } : null,
    ...(members === undefined ? {} : { members }),
  };
}
