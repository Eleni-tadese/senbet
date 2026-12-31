import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { contributionJson } from "@server/office/json";
import { json } from "@server/http";

// GET /api/contributions/mine/  : my own contributions, newest month first (cancelled ones are not shown).
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const rows = await db.contribution.findMany({ where: { userId: gate.user.id, voidedAt: null }, orderBy: [{ ethYear: "desc" }, { ethMonth: "desc" }] });
  return json({ total: Math.round(rows.reduce((sum, c) => sum + Number(c.amount.toString()), 0) * 100) / 100, rows: rows.map(contributionJson) });
}
