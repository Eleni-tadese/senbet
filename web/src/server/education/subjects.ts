// The rules for a subject. No database code here, so the rules can be tested on their own.

/** The roles that may manage subjects. */
export const SUBJECT_MANAGERS = ["SuperAdmin", "EducationHead"];

export type SubjectChanges = { name?: string; nameAm?: string | null; position?: number; isActive?: boolean; levelIds?: number[] };

/**
 * Check what was sent for a new subject or a change. Only fields that were sent are looked at.
 * `levels` is the full list of level ids the subject is taught in.
 */
export function checkSubject(sent: Record<string, unknown>, isNew: boolean): { changes: SubjectChanges } | { errors: Record<string, string[]> } {
  const changes: SubjectChanges = {};
  const errors: Record<string, string[]> = {};
  const oneLine = (value: unknown) => String(value ?? "").split(/\s+/).filter(Boolean).join(" ");

  if ("name" in sent || isNew) {
    const name = oneLine(sent.name);
    if (!name) errors.name = ["Give the subject a name."];
    else if (name.length > 100) errors.name = ["The name can have at most 100 characters."];
    else changes.name = name;
  }
  if ("name_am" in sent) {
    const nameAm = oneLine(sent.name_am);
    if (nameAm.length > 100) errors.name_am = ["The name can have at most 100 characters."];
    else changes.nameAm = nameAm || null;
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
  if ("levels" in sent) {
    const list = sent.levels;
    if (Array.isArray(list) && list.every((id) => Number.isInteger(id) && (id as number) > 0)) changes.levelIds = [...new Set(list as number[])];
    else errors.levels = ["Must be a list of levels."];
  }
  return Object.keys(errors).length ? { errors } : { changes };
}

/** A subject as the screens receive it, with the ids of the levels it is taught in. */
export function subjectJson(s: { id: number; name: string; nameAm: string | null; position: number; isActive: boolean; levels?: { levelId: number }[] }) {
  return {
    id: s.id,
    name: s.name,
    name_am: s.nameAm,
    position: s.position,
    is_active: s.isActive,
    ...(s.levels ? { levels: s.levels.map((l) => l.levelId).sort((a, b) => a - b) } : {}),
  };
}
