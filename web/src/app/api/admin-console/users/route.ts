import { adminUserJson, USER_WITH_ALL, userFilter } from "@server/admin/users";
import { requireUser, SUPER_ADMIN } from "@server/auth/guard";
import { db } from "@server/db";
import { json, pageWindow } from "@server/http";

// GET /api/admin-console/users/  : everybody with an account, one page at a time, with search and filters.
export async function GET(request: Request) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const where = userFilter(new URL(request.url).searchParams);
  const window = pageWindow(request);
  const [count, users] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, include: USER_WITH_ALL, orderBy: [{ firstName: "asc" }, { lastName: "asc" }, { id: "asc" }], skip: window.skip, take: window.take }),
  ]);
  return json(window.wrap(count, users.map(adminUserJson)));
}
