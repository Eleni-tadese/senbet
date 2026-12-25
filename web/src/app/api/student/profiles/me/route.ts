import { currentUser } from "@server/auth/users";
import { db } from "@server/db";
import { detail, fieldErrors, json, readFields } from "@server/http";
import { checkProfileUpdate } from "@server/members/profile";
import { profileJson } from "@server/members/profile-json";

const NOT_SIGNED_IN = "Authentication credentials were not provided.";

/** The member's own profile row (made now if an old account has none yet). */
async function ownProfile(userId: number) {
  return db.memberProfile.upsert({ where: { userId }, update: {}, create: { userId } });
}

// GET /api/student/profiles/me/  : my own profile.
export async function GET(request: Request) {
  const user = await currentUser(request);
  if (!user) return detail(NOT_SIGNED_IN, 401);
  return json(profileJson(await ownProfile(user.id), user));
}

// PATCH /api/student/profiles/me/  : change my own profile. Only the fields that are sent change.
export async function PATCH(request: Request) {
  const user = await currentUser(request);
  if (!user) return detail(NOT_SIGNED_IN, 401);
  const profile = await ownProfile(user.id);
  const checked = checkProfileUpdate(await readFields(request), profile);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const saved = await db.memberProfile.update({ where: { id: profile.id }, data: checked.changes });
  return json(profileJson(saved, user));
}

export { PATCH as PUT };
