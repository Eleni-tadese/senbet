import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { announcementJson } from "@server/office/json";
import { ANNOUNCEMENT_ROLES, checkAnnouncement } from "@server/office/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/announcements/<id>/  : change it, or end it now with { end: true }. Announcements are never deleted.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, ...ANNOUNCEMENT_ROLES);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const found = Number.isFinite(id) ? await db.announcement.findUnique({ where: { id } }) : null;
  if (!found) return detail("Announcement not found.", 404);
  const body = await readBody(request);
  if (body.end === true) {
    const now = new Date();
    // one that has not started yet ends at its start, so it is never shown
    const endsAt = found.publishAt.getTime() >= now.getTime() ? new Date(found.publishAt.getTime() + 1) : now;
    return json(announcementJson(await db.announcement.update({ where: { id }, data: { endsAt }, include: { level: true } })));
  }
  const checked = checkAnnouncement(body, found);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const a = checked.announcement;
  if (a.levelId && a.levelId !== found.levelId && !(await db.level.findFirst({ where: { id: a.levelId, isActive: true } }))) return fieldErrors({ level: ["Choose a grade that is in use."] });
  return json(announcementJson(await db.announcement.update({ where: { id }, data: a, include: { level: true } })));
}
