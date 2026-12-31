import { db } from "@server/db";
import { announcementJson, shownNow } from "@server/office/json";
import { json } from "@server/http";

// GET /api/public/announcements/  : the public announcements shown now, newest first. Open to everyone.
export async function GET() {
  const now = new Date();
  const rows = await db.announcement.findMany({ where: { audience: "PUBLIC", ...shownNow(now) }, orderBy: [{ publishAt: "desc" }, { id: "desc" }], take: 5 });
  return json(rows.map((a) => announcementJson(a, now)));
}
