// The rules for a level (a pre-school class, a grade, or a step course).
// No database code here, so the rules can be tested on their own.

export const LEVEL_KINDS = ["PRESCHOOL", "GRADE", "COURSE"] as const;
export type LevelKindName = (typeof LEVEL_KINDS)[number];

/** The roles that may manage the list of levels. */
export const LEVEL_MANAGERS = ["SuperAdmin", "EducationHead"];

export type LevelChanges = { name?: string; nameAm?: string | null; kind?: LevelKindName; position?: number; isActive?: boolean };

/**
 * Check what was sent for a new level or a change. Only fields that were sent are looked at.
 * For a new level the name is required.
 */
export function checkLevel(sent: Record<string, unknown>, isNew: boolean): { changes: LevelChanges } | { errors: Record<string, string[]> } {
  const changes: LevelChanges = {};
  const errors: Record<string, string[]> = {};
  const clean = (value: unknown) => String(value ?? "").split(/\s+/).filter(Boolean).join(" ");

  if ("name" in sent || isNew) {
    const name = clean(sent.name);
    if (!name) errors.name = ["Give the level a name."];
    else if (name.length > 60) errors.name = ["The name can have at most 60 characters."];
    else changes.name = name;
  }
  if ("name_am" in sent) {
    const nameAm = clean(sent.name_am);
    if (nameAm.length > 60) errors.name_am = ["The name can have at most 60 characters."];
    else changes.nameAm = nameAm || null;
  }
  if ("kind" in sent) {
    if (LEVEL_KINDS.includes(sent.kind as LevelKindName)) changes.kind = sent.kind as LevelKindName;
    else errors.kind = [`Must be one of: ${LEVEL_KINDS.join(", ")}.`];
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
  return Object.keys(errors).length ? { errors } : { changes };
}

/** A level as the screens receive it. */
export function levelJson(level: { id: number; name: string; nameAm: string | null; kind: string; position: number; isActive: boolean }, members?: number) {
  return {
    id: level.id,
    name: level.name,
    name_am: level.nameAm,
    kind: level.kind,
    position: level.position,
    is_active: level.isActive,
    ...(members === undefined ? {} : { members }),
  };
}

/** The short form used inside a person's record. */
export const levelBrief = (level: { id: number; name: string; nameAm: string | null } | null | undefined) =>
  level ? { id: level.id, name: level.name, name_am: level.nameAm } : null;
