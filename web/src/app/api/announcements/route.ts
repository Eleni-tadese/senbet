import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { announcementJson, shownNow } from "@server/office/json";
import { ANNOUNCEMENT_ROLES, checkAnnouncement } from "@server/office/rules";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/announcements/  : the announcements shown to me now (public ones, and members-only ones for everyone or for my grade).
// Those who write announcements get all of them (?all=1), also the scheduled and the ended ones.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const now = new Date();
  const canManage = gate.user.roles.some((r) => ANNOUNCEMENT_ROLES.includes(r.role.name));
  const all = canManage && new URL(request.url).searchParams.get("all") === "1";
  const profile = await db.memberProfile.findUnique({ where: { userId: gate.user.id }, select: { levelId: true } });
  const rows = await db.announcement.findMany({
    where: all ? {} : { AND: [shownNow(now), { OR: [{ levelId: null }, ...(profile?.levelId ? [{ levelId: profile.levelId }] : [])] }] },
    include: { level: true },
    orderBy: [{ publishAt: "desc" }, { id: "desc" }],
    take: 200,
  });
  return json({ can_manage: canManage, announcements: rows.map((a) => announcementJson(a, now)) });
}

// POST /api/announcements/  { title, body, audience?, level?, publish_at?, ends_at? }  : write an announcement.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...ANNOUNCEMENT_ROLES);
  if ("response" in gate) return gate.response;
  const checked = checkAnnouncement(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const a = checked.announcement;
  if (a.levelId && !(await db.level.findFirst({ where: { id: a.levelId, isActive: true } }))) return fieldErrors({ level: ["Choose a grade that is in use."] });
  const made = await db.announcement.create({ data: { ...a, createdById: gate.user.id }, include: { level: true } });
  return json(announcementJson(made), 201);
}
