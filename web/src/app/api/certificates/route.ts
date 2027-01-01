import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { certificateJson, checkCertificate } from "@server/education/certificates";
import { todayInEthiopia } from "@server/education/lessons";
import { PROMOTION_ROLES } from "@server/education/promotion";
import { fullName } from "@server/followup/case-json";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/certificates/  : every certificate written down, newest first. For the administrator and the education head.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...PROMOTION_ROLES);
  if ("response" in gate) return gate.response;
  const rows = await db.certificate.findMany({ include: { user: true, level: true }, orderBy: [{ issuedOn: "desc" }, { id: "desc" }], take: 300 });
  return json(rows.map((c) => ({ ...certificateJson(c), user: { id: c.user.id, full_name: fullName(c.user) } })));
}

// POST /api/certificates/  { user, title, number, issuer, issued_on, level?, note? }  : write down a certificate a member received.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...PROMOTION_ROLES);
  if ("response" in gate) return gate.response;
  const checked = checkCertificate(await readBody(request), todayInEthiopia());
  if ("errors" in checked) return fieldErrors(checked.errors);
  const c = checked.certificate;
  const member = await db.user.findFirst({ where: { id: c.userId, isActive: true } });
  if (!member) return fieldErrors({ user: ["Choose an active member."] });
  if (c.levelId && !(await db.level.findUnique({ where: { id: c.levelId } }))) return fieldErrors({ level: ["Choose a grade from the list."] });
  if (await db.certificate.findFirst({ where: { number: { equals: c.number, mode: "insensitive" }, issuer: { equals: c.issuer, mode: "insensitive" } } })) {
    return fieldErrors({ number: ["A certificate with this number from this issuer is already written down."] });
  }
  const made = await db.certificate.create({ data: { ...c, createdById: gate.user.id }, include: { level: true } });
  return json({ ...certificateJson(made), user: { id: member.id, full_name: fullName(member) } }, 201);
}
