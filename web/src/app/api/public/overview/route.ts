import { db } from "@server/db";
import { json } from "@server/http";

// GET /api/public/overview/  : a few numbers for the home and about pages.
// Open to everyone, so it gives counts only: never a name or any other personal detail.
export async function GET() {
  const [members, levels, teachers] = await Promise.all([
    // people who can sign in and have not left
    db.user.count({ where: { isActive: true, profile: { is: { status: { not: "LEFT" } } } } }),
    db.level.count({ where: { isActive: true } }),
    db.user.count({ where: { isActive: true, roles: { some: { role: { name: "Teacher" } } } } }),
  ]);
  return json({
    stats: {
      members,
      levels,
      teachers,
      service_departments: 0, // counted when service departments are built
      events: 0, // counted when events are built
    },
    groups: [], // the service departments shown on the about page, when they are built
  });
}
