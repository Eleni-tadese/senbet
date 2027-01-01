import { db } from "@server/db";
import { momentInEthiopia, partsInEthiopia } from "@server/events/rules";
import { json } from "@server/http";

// GET /api/public/events/  : the next three published events, for the home page. Open to everyone,
// so it gives only what a notice board would: name, kind, day, time and place. Never who made it or who comes.
// An overnight event (a trip) is not shown to the public: where the children sleep is for members only.
export async function GET() {
  const now = new Date();
  const today = momentInEthiopia(partsInEthiopia(now).day, "00:00");
  const events = await db.event.findMany({
    where: { status: "PUBLISHED", isOvernight: false, OR: [{ endsAt: { gte: now } }, { endsAt: null, startsAt: { gte: today } }] },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    take: 3,
  });
  return json(
    events.map((e) => {
      const start = partsInEthiopia(e.startsAt);
      return { id: e.id, title: e.title, title_am: e.titleAm, kind: e.kind, date: start.day, start_time: start.time, place: e.place };
    }),
  );
}
