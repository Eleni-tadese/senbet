import { currentUser } from "@server/auth/users";
import { db } from "@server/db";
import { photoProblem } from "@server/files/photo-rules";
import { removeImage, storageReady, storeImage } from "@server/files/storage";
import { detail, fieldErrors, json, readForm } from "@server/http";
import { checkProfileUpdate } from "@server/members/profile";
import { profileJson } from "@server/members/profile-json";

const NOT_SIGNED_IN = "Authentication credentials were not provided.";

/** The member's own profile row (made now if an old account has none yet). */
async function ownProfile(userId: number) {
  return db.memberProfile.upsert({ where: { userId }, update: {}, create: { userId }, include: { level: true } });
}

// GET /api/student/profiles/me/  : my own profile.
export async function GET(request: Request) {
  const user = await currentUser(request);
  if (!user) return detail(NOT_SIGNED_IN, 401);
  return json(profileJson(await ownProfile(user.id), user));
}

// PATCH /api/student/profiles/me/  : change my own profile. Only the fields that are sent change.
// A photo is sent as the file "profile_image"; sending profile_image="" removes the photo.
export async function PATCH(request: Request) {
  const user = await currentUser(request);
  if (!user) return detail(NOT_SIGNED_IN, 401);
  const profile = await ownProfile(user.id);
  const { fields, files } = await readForm(request);

  // 1. Check everything first, so nothing is uploaded when the form has a problem.
  const checked = checkProfileUpdate(fields, profile);
  const errors: Record<string, string[]> = "errors" in checked ? checked.errors : {};
  const photo = files.profile_image;
  if (photo) {
    const problem = photoProblem(photo);
    if (problem) errors.profile_image = [problem];
    else if (!storageReady()) errors.profile_image = ["Photos cannot be saved yet: the file storage is not set up."];
  }
  if (Object.keys(errors).length || "errors" in checked) return fieldErrors(errors);

  // 2. Store the new photo (or take the photo away), then save.
  const data: Record<string, unknown> = { ...checked.changes };
  const oldStoreId = profile.photoStoreId;
  let replaced = false;
  if (photo) {
    try {
      const stored = await storeImage(photo, "senbet/members");
      data.photoUrl = stored.url;
      data.photoStoreId = stored.storeId;
      replaced = true;
    } catch {
      return fieldErrors({ profile_image: ["The photo could not be saved. Please try again."] });
    }
  } else if (fields.profile_image === "") {
    data.photoUrl = null;
    data.photoStoreId = null;
    replaced = true;
  }
  const saved = await db.memberProfile.update({ where: { id: profile.id }, data, include: { level: true } });

  // 3. The old photo is no longer used: remove it from the storage.
  if (replaced && oldStoreId) await removeImage(oldStoreId);
  return json(profileJson(saved, user));
}

export { PATCH as PUT };
