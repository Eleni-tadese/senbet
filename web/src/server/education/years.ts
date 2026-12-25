// The rules for an academic year. No database code here, so the rules can be tested on their own.

export const YEAR_MANAGERS = ["SuperAdmin", "EducationHead"];

export type YearChanges = { year?: number; startDate?: Date; endDate?: Date; isCurrent?: true };

const readDay = (value: unknown): Date | null => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
};

/**
 * Check what was sent for a new year or a change.
 * `existing` is the year being changed (so a new start can be checked against the old end).
 */
export function checkYear(
  sent: Record<string, unknown>,
  existing?: { startDate: Date; endDate: Date },
): { changes: YearChanges } | { errors: Record<string, string[]> } {
  const changes: YearChanges = {};
  const errors: Record<string, string[]> = {};
  const isNew = !existing;

  if ("year" in sent || isNew) {
    const year = Number(sent.year);
    if (Number.isInteger(year) && year >= 1990 && year <= 2200) changes.year = year;
    else errors.year = ["Write the Ethiopian year, for example 2019."];
  }
  for (const [name, key] of [["start_date", "startDate"], ["end_date", "endDate"]] as const) {
    if (!(name in sent) && !isNew) continue;
    const day = readDay(sent[name]);
    if (day) changes[key] = day;
    else errors[name] = ["Choose a date."];
  }
  if ("is_current" in sent) {
    // A year is made current; it stops being current only when another year takes over.
    if (sent.is_current === true) changes.isCurrent = true;
    else errors.is_current = ["To change the current year, make another year the current one."];
  }

  const start = changes.startDate ?? existing?.startDate;
  const end = changes.endDate ?? existing?.endDate;
  if (start && end && !errors.start_date && !errors.end_date) {
    const days = (end.getTime() - start.getTime()) / 86400000;
    if (days <= 0) errors.end_date = ["The year must end after it starts."];
    else if (days > 400) errors.end_date = ["A year cannot be longer than 400 days."];
  }
  return Object.keys(errors).length ? { errors } : { changes };
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** A year as the screens receive it. */
export function yearJson(y: { id: number; year: number; startDate: Date; endDate: Date; isCurrent: boolean }) {
  return { id: y.id, year: y.year, start_date: day(y.startDate), end_date: day(y.endDate), is_current: y.isCurrent };
}
