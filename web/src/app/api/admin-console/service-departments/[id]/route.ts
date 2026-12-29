import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { syncHeadRole } from "@server/departments/head-role";
import { WITH_HEAD_AND_COUNT } from "@server/departments/queries";
import { checkDepartment, DEPARTMENT_MANAGERS, departmentJson } from "@server/departments/rules";
import { photoProblem } from "@server/files/photo-rules";
import { removeImage, storageReady, storeImage } from "@server/files/storage";
import { detail, fieldErrors, json, readForm } from "@server/http";

// PATCH /api/admin-console/service-departments/<id>/  : rename, describe, move, switch on or off, or change who leads it.
// A department is never deleted: people's service history points at it.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request, ...DEPARTMENT_MANAGERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const existing = Number.isFinite(id) ? await db.serviceDepartment.findUnique({ where: { id } }) : null;
  if (!existing) return detail("Department not found.", 404);

  // The form may carry a picture (the file "photo"); photo="" takes the picture away.
  const { fields: sent, files } = await readForm(request);
  // a form sends everything as text: turn the two non-text fields back
  if (sent.is_active === "true" || sent.is_active === "false") sent.is_active = sent.is_active === "true";
  if (sent.head === "null") sent.head = null;
  const checked = checkDepartment(sent, false);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const photo = files.photo;
  if (photo) {
    const problem = photoProblem(photo);
    if (problem) return fieldErrors({ photo: [problem] });
    if (!storageReady()) return fieldErrors({ photo: ["Photos cannot be saved yet: the file storage is not set up."] });
  }
  const { headId, ...fields } = checked.changes;
  if (fields.name && (await db.serviceDepartment.findFirst({ where: { id: { not: id }, name: { equals: fields.name, mode: "insensitive" } } }))) {
    return fieldErrors({ name: ["A department with this name already exists."] });
  }
  if (headId && headId !== existing.headId && !(await db.user.findFirst({ where: { id: headId, isActive: true } }))) {
    return fieldErrors({ head: ["Choose an active person."] });
  }

  // store the new picture first; the old one is removed after the save
  let picture: { photoUrl: string | null; photoStoreId: string | null } | undefined;
  if (photo) {
    try {
      const stored = await storeImage(photo, "senbet/departments");
      picture = { photoUrl: stored.url, photoStoreId: stored.storeId };
    } catch {
      return fieldErrors({ photo: ["The photo could not be saved. Please try again."] });
    }
  } else if (sent.photo === "") {
    picture = { photoUrl: null, photoStoreId: null };
  }

  const saved = await db.$transaction(async (tx) => {
    await tx.serviceDepartment.update({ where: { id }, data: { ...fields, ...(picture ?? {}), ...(headId !== undefined ? { headId } : {}) } });
    // the old head may lose the "Department head" role, the new one gets it
    if (headId !== undefined) await syncHeadRole(tx, [existing.headId, headId]);
    return tx.serviceDepartment.findUniqueOrThrow({ where: { id }, include: WITH_HEAD_AND_COUNT });
  });
  if (picture && existing.photoStoreId) await removeImage(existing.photoStoreId);
  return json(departmentJson(saved, saved._count.members));
}
