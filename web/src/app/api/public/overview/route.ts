import { db } from "@server/db";
import { cardUrl } from "@server/files/storage";
import { json } from "@server/http";

// GET /api/public/overview/  : a few numbers for the home and about pages.
// Open to everyone, so it gives counts only: never a name or any other personal detail.
export async function GET() {
  const [members, levels, teachers, departments, events] = await Promise.all([
    // people who can sign in and have not left
    db.user.count({ where: { isActive: true, profile: { is: { status: { not: "LEFT" } } } } }),
    db.level.count({ where: { isActive: true } }),
    db.user.count({ where: { isActive: true, roles: { some: { role: { name: "Teacher" } } } } }),
    db.serviceDepartment.findMany({ where: { isActive: true }, orderBy: [{ position: "asc" }, { id: "asc" }] }),
    // events that members were told about (held or still to come)
    db.event.count({ where: { status: "PUBLISHED" } }),
  ]);
  return json({
    stats: {
      members,
      levels,
      teachers,
      service_departments: departments.length,
      events,
    },
    // the service departments, for the about page (what they are, never who is in them)
    groups: departments.map((d) => ({ id: d.id, name: d.name, name_am: d.nameAm, summary: d.summary ?? "", photo: cardUrl(d.photoUrl) })),
  });
}
