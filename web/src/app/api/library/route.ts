import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { libraryJson } from "@server/catalogue/json";
import { checkLibraryItem, LIBRARY_ROLES } from "@server/catalogue/rules";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/library/?q=  : the books and files of the library, by name. Members see the ones in use; the managers see all.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  const canManage = gate.user.roles.some((r) => LIBRARY_ROLES.includes(r.role.name));
  const items = await db.libraryItem.findMany({
    where: {
      ...(canManage ? {} : { isActive: true }),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { author: { contains: q, mode: "insensitive" } }, { category: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    take: 300,
  });
  return json({ can_manage: canManage, items: items.map(libraryJson) });
}

// POST /api/library/  { title, kind?, url?, author?, category?, description?, copies? }  : add a book or a file.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...LIBRARY_ROLES);
  if ("response" in gate) return gate.response;
  const checked = checkLibraryItem(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  return json(libraryJson(await db.libraryItem.create({ data: { ...checked.item, createdById: gate.user.id } })), 201);
}
