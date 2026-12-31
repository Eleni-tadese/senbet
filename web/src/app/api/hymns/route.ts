import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { hymnJson } from "@server/catalogue/json";
import { checkHymn, HYMN_CATEGORIES, HYMN_ROLES } from "@server/catalogue/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

const manages = (user: { roles: { role: { name: string } }[] }) => user.roles.some((r) => HYMN_ROLES.includes(r.role.name));

// GET /api/hymns/?q=&category=  : the hymns, by name. Members see only the published ones; the hymn department sees drafts too.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").trim();
  const category = (params.get("category") ?? "").toUpperCase();
  const canManage = manages(gate.user);
  const hymns = await db.hymn.findMany({
    where: {
      ...(canManage ? {} : { status: "PUBLISHED" }),
      ...((HYMN_CATEGORIES as readonly string[]).includes(category) ? { category: category as (typeof HYMN_CATEGORIES)[number] } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { lyrics: { contains: q, mode: "insensitive" } }, { occasion: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: [{ title: "asc" }, { id: "asc" }],
    take: 300,
  });
  return json({ can_manage: canManage, hymns: hymns.map((h) => hymnJson(h)) });
}

// POST /api/hymns/  { title, lyrics, category?, occasion?, audio_url?, source?, status? }  : add a hymn (a draft unless it says published).
export async function POST(request: Request) {
  const gate = await requireUser(request, ...HYMN_ROLES);
  if ("response" in gate) return gate.response;
  const checked = checkHymn(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  if (await db.hymn.findFirst({ where: { title: { equals: checked.hymn.title, mode: "insensitive" } } })) return fieldErrors({ title: ["A hymn with this name already exists."] });
  const made = await db.hymn.create({ data: { ...checked.hymn, createdById: gate.user.id } });
  return json(hymnJson(made), 201);
}
