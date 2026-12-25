// A level is a pre-school class, a grade, or a step course of the Sunday school.
export type LevelBrief = { id: number; name: string; name_am: string | null };
export type Level = LevelBrief & { kind: "PRESCHOOL" | "GRADE" | "COURSE"; position: number; is_active: boolean; members?: number };

/** The level's name in the reader's language (the Amharic name when there is one and the site is in Amharic). */
export function levelName(level: { name: string; name_am?: string | null } | null | undefined, lang?: string): string {
  if (!level) return "";
  return lang?.startsWith("am") && level.name_am ? level.name_am : level.name;
}
