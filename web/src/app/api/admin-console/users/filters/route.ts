import { requireUser, SUPER_ADMIN } from "@server/auth/guard";
import { json } from "@server/http";

// GET /api/admin-console/users/filters/  : the choices for the extra filters of the Users list.
// The campus filters (year, department, dorm, section) do not exist in a Sunday school, so the lists are empty.
export async function GET(request: Request) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  return json({ batches: [], departments: [], dorm_blocks: [], sections: [], groups: [], counts: {} });
}
