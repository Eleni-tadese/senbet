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
  // how many copies of each book are with members now
  const out = await db.libraryLoan.groupBy({ by: ["itemId"], where: { returnedOn: null, itemId: { in: items.map((i) => i.id) } }, _count: { _all: true } });
  const outOf = new Map(out.map((o) => [o.itemId, o._count._all]));
  return json({ can_manage: canManage, items: items.map((i) => ({ ...libraryJson(i), on_loan: outOf.get(i.id) ?? 0 })) });
}

// POST /api/library/  { title, kind?, url?, author?, category?, description?, copies? }  : add a book or a file.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...LIBRARY_ROLES);
  if ("response" in gate) return gate.response;
  const checked = checkLibraryItem(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  return json(libraryJson(await db.libraryItem.create({ data: { ...checked.item, createdById: gate.user.id } })), 201);
}
