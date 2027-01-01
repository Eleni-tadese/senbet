// The rules for the hymn library and the book and file library. No database code here.

export const HYMN_ROLES = ["SuperAdmin", "HymnLeader"];
export const LIBRARY_ROLES = ["SuperAdmin", "EducationHead"];
export const HYMN_CATEGORIES = ["WEEKLY", "FEAST", "SPECIAL"] as const;
export type HymnCategoryName = (typeof HYMN_CATEGORIES)[number];
export const LIBRARY_KINDS = ["FILE", "BOOK"] as const;
export type LibraryKindName = (typeof LIBRARY_KINDS)[number];

const words = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const empty = (v: unknown) => v === null || v === undefined || v === "";

/** A web address that starts with http:// or https://, or null when it is not one. */
export function readLink(value: unknown): string | null {
  const text = words(value);
  if (!text || text.length > 500) return null;
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:" ? text : null;
  } catch {
    return null;
  }
}

export type HymnFields = { title: string; category: HymnCategoryName; occasion: string | null; lyrics: string; audioUrl: string | null; source: string | null; status: "DRAFT" | "PUBLISHED" };

/** Check what was sent for a new hymn or a change. Only the fields that were sent change. */
export function checkHymn(sent: Record<string, unknown>, existing: HymnFields | null): { hymn: HymnFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  let title = existing?.title ?? "";
  if ("title" in sent || !existing) {
    title = words(sent.title);
    if (!title) errors.title = ["Give the hymn a name."];
    else if (title.length > 200) errors.title = ["The name is too long (200 characters at most)."];
  }
  let lyrics = existing?.lyrics ?? "";
  if ("lyrics" in sent || !existing) {
    lyrics = words(sent.lyrics);
    if (!lyrics) errors.lyrics = ["Write the words of the hymn."];
    else if (lyrics.length > 20000) errors.lyrics = ["The words are too long."];
  }
  let category = existing?.category ?? "WEEKLY";
  if ("category" in sent && !empty(sent.category)) {
    const c = words(sent.category).toUpperCase();
    if ((HYMN_CATEGORIES as readonly string[]).includes(c)) category = c as HymnCategoryName;
    else errors.category = ["Choose weekly, feast or special."];
  }
  const short = (key: string, old: string | null, max: number) => {
    if (!(key in sent)) return old;
    const value = words(sent[key]);
    if (value.length > max) errors[key] = [`Too long (${max} characters at most).`];
    return value || null;
  };
  const occasion = short("occasion", existing?.occasion ?? null, 100);
  const source = short("source", existing?.source ?? null, 200);
  let audioUrl = existing?.audioUrl ?? null;
  if ("audio_url" in sent) {
    if (empty(sent.audio_url)) audioUrl = null;
    else if (readLink(sent.audio_url)) audioUrl = readLink(sent.audio_url);
    else errors.audio_url = ["Enter a full web address that starts with https://, or leave it empty."];
  }
  let status = existing?.status ?? "DRAFT";
  if ("status" in sent && !empty(sent.status)) {
    const s = words(sent.status).toUpperCase();
    if (s === "DRAFT" || s === "PUBLISHED") status = s;
    else errors.status = ["Choose draft or published."];
  }
  if (Object.keys(errors).length) return { errors };
  return { hymn: { title, category, occasion, lyrics, audioUrl, source, status } };
}

export type LibraryFields = { title: string; author: string | null; category: string | null; kind: LibraryKindName; description: string | null; url: string | null; copies: number | null; isActive: boolean };

/** Check what was sent for a new library item or a change. A file needs its link; a paper book needs none. */
export function checkLibraryItem(sent: Record<string, unknown>, existing: LibraryFields | null): { item: LibraryFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  let title = existing?.title ?? "";
  if ("title" in sent || !existing) {
    title = words(sent.title);
    if (!title) errors.title = ["Give it a name."];
    else if (title.length > 200) errors.title = ["The name is too long (200 characters at most)."];
  }
  const short = (key: string, old: string | null, max: number) => {
    if (!(key in sent)) return old;
    const value = words(sent[key]);
    if (value.length > max) errors[key] = [`Too long (${max} characters at most).`];
    return value || null;
  };
  const author = short("author", existing?.author ?? null, 150);
  const category = short("category", existing?.category ?? null, 100);
  const description = short("description", existing?.description ?? null, 5000);
  let kind = existing?.kind ?? "FILE";
  if ("kind" in sent && !empty(sent.kind)) {
    const k = words(sent.kind).toUpperCase();
    if ((LIBRARY_KINDS as readonly string[]).includes(k)) kind = k as LibraryKindName;
    else errors.kind = ["Choose file or book."];
  }
  let url = existing?.url ?? null;
  if ("url" in sent) {
    if (empty(sent.url)) url = null;
    else if (readLink(sent.url)) url = readLink(sent.url);
    else errors.url = ["Enter a full web address that starts with https://."];
  }
  let copies = existing?.copies ?? null;
  if ("copies" in sent) {
    if (empty(sent.copies)) copies = null;
    else if (Number.isInteger(Number(sent.copies)) && Number(sent.copies) >= 0 && Number(sent.copies) <= 100000) copies = Number(sent.copies);
    else errors.copies = ["Enter how many copies, a whole number."];
  }
  let isActive = existing?.isActive ?? true;
  if ("is_active" in sent) isActive = sent.is_active === true || sent.is_active === "true";
  if (kind === "FILE" && !url && !errors.url) errors.url = ["A file needs the web address where it can be opened."];
  if (Object.keys(errors).length) return { errors };
  return { item: { title, author, category, kind, description, url, copies: kind === "BOOK" ? copies : null, isActive } };
}

// ---- hymn plans

export type PlanFields = { title: string; date: Date; note: string | null; status: "DRAFT" | "PUBLISHED"; eventId: number | null; hymnIds: number[] };
const realDay = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v ? new Date(v + "T00:00:00Z") : null);

/** Check a hymn plan: a title, the day, and the hymns in order (each once). A published plan needs at least one hymn. */
export function checkPlan(sent: Record<string, unknown>, existing: PlanFields | null): { plan: PlanFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  let title = existing?.title ?? "";
  if ("title" in sent || !existing) {
    title = words(sent.title);
    if (!title) errors.title = ["Say what the plan is for (a Sunday, a feast…)."];
    else if (title.length > 200) errors.title = ["Too long (200 characters at most)."];
  }
  let date = existing?.date ?? new Date(0);
  if ("date" in sent || !existing) {
    const day = realDay(sent.date);
    if (day) date = day;
    else errors.date = ["Choose the day."];
  }
  let note = existing?.note ?? null;
  if ("note" in sent) {
    const value = words(sent.note);
    if (value.length > 2000) errors.note = ["The note is too long."];
    note = value || null;
  }
  let eventId = existing?.eventId ?? null;
  if ("event" in sent) {
    if (empty(sent.event)) eventId = null;
    else if (Number.isInteger(Number(sent.event)) && Number(sent.event) > 0) eventId = Number(sent.event);
    else errors.event = ["Choose an event from the list, or leave it empty."];
  }
  let hymnIds = existing?.hymnIds ?? [];
  if ("hymns" in sent) {
    const list = Array.isArray(sent.hymns) ? sent.hymns.map(Number) : null;
    if (!list || list.some((id) => !Number.isInteger(id) || id <= 0)) errors.hymns = ["Send the hymns as a list."];
    else if (new Set(list).size !== list.length) errors.hymns = ["The same hymn is in the plan twice."];
    else if (list.length > 40) errors.hymns = ["A plan can have at most 40 hymns."];
    else hymnIds = list;
  }
  let status = existing?.status ?? "DRAFT";
  if ("status" in sent && !empty(sent.status)) {
    const s = words(sent.status).toUpperCase();
    if (s === "DRAFT" || s === "PUBLISHED") status = s;
    else errors.status = ["Choose draft or published."];
  }
  if (Object.keys(errors).length) return { errors };
  if (status === "PUBLISHED" && hymnIds.length === 0) return { errors: { hymns: ["Add at least one hymn before publishing."] } };
  return { plan: { title, date, note, status, eventId, hymnIds } };
}

// ---- lending paper books

/** Why this book cannot be lent now, or null when it can. `out` = how many copies are with members now. */
export function lendProblem(item: { kind: string; isActive: boolean; copies: number | null }, out: number): string | null {
  if (item.kind !== "BOOK") return "Only paper books are lent. A file is opened by its link.";
  if (!item.isActive) return "This book is switched off.";
  // a book with no number of copies written down counts as one copy
  if (out >= (item.copies ?? 1)) return "All copies of this book are with members now.";
  return null;
}
