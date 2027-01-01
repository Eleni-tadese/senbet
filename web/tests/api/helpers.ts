// Shared helpers for the API tests. They talk to the private test copy of the app
// (started by scripts/test-api.mjs) and look into the TEST database directly.
import pg from "pg";

export const BASE = process.env.TEST_BASE_URL ?? "";
if (!BASE) throw new Error("Run these tests with:  npm run test:api");

// Every account a test makes uses this ending, so the clean-up can find exactly those rows.
export const TEST_DOMAIN = "@senbet-test.invalid";
// Things other than accounts that a test makes (levels…) start with this, for the same reason.
export const TEST_PREFIX = "zz-test-";
export const newName = () => `${TEST_PREFIX}${Date.now()}${Math.floor(Math.random() * 1e6)}`;
export const newEmail = () => `t${Date.now()}${Math.floor(Math.random() * 1e6)}${TEST_DOMAIN}`;

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
export const sql = (text: string, values: unknown[] = []) => pool.query(text, values).then((r) => r.rows);

/** Remove the rows made by tests (only addresses ending in the test domain), then close the connection. */
export async function cleanUp() {
  // marks and tests made by tests (a test's name starts with the test prefix)
  await sql(`DELETE FROM "marks" WHERE "assessment_id" IN (SELECT "id" FROM "assessments" WHERE "title" LIKE $1)`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "assessments" WHERE "title" LIKE $1`, [TEST_PREFIX + "%"]);
  // attendance rows go first, because a lesson with attendance cannot be removed
  await sql(`DELETE FROM "lesson_attendance" WHERE "lesson_id" IN (SELECT "id" FROM "lessons" WHERE "topic" LIKE $1)`, [TEST_PREFIX + "%"]);
  // lessons made by tests carry a topic that starts with the test prefix
  await sql(`DELETE FROM "lessons" WHERE "topic" LIKE $1`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "event_attendance" WHERE "event_id" IN (SELECT "id" FROM "events" WHERE "title" LIKE $1)`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "announcements" WHERE "title" LIKE $1`, [TEST_PREFIX + "%"]);
  // contributions of test accounts go before the accounts (a member with money records cannot be removed)
  await sql(`DELETE FROM "contributions" WHERE "user_id" IN (SELECT "id" FROM "users" WHERE "email" LIKE $1)`, ["%" + TEST_DOMAIN]);
  await sql(`DELETE FROM "service_plans" WHERE "title" LIKE $1`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "library_loans" WHERE "item_id" IN (SELECT "id" FROM "library_items" WHERE "title" LIKE $1)`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "hymns" WHERE "title" LIKE $1`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "library_items" WHERE "title" LIKE $1`, [TEST_PREFIX + "%"]);
  // events made by tests carry a title that starts with the test prefix
  await sql(`DELETE FROM "events" WHERE "title" LIKE $1`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "users" WHERE "email" LIKE $1`, ["%" + TEST_DOMAIN]);
  await sql(`DELETE FROM "subjects" WHERE "name" LIKE $1`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "levels" WHERE "name" LIKE $1`, [TEST_PREFIX + "%"]);
  await sql(`DELETE FROM "service_departments" WHERE "name" LIKE $1`, [TEST_PREFIX + "%"]);
  // test school years use year numbers 2150 and later; the real current year is given back its place
  await sql(`DELETE FROM "academic_years" WHERE "year" >= 2150`);
  await sql(`UPDATE "academic_years" SET "is_current" = true WHERE "year" = (SELECT max("year") FROM "academic_years") AND NOT EXISTS (SELECT 1 FROM "academic_years" WHERE "is_current")`);
  await pool.end();
}

export async function call(method: string, path: string, body?: unknown, token?: string) {
  const response = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `JWT ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

export const person = (email: string, extra: Record<string, unknown> = {}) => ({
  email,
  username: email,
  first_name: "Abel",
  middle_name: "",
  last_name: "Tesfaye",
  gender: "M",
  password: "Good-pass-2026",
  ...extra,
});

/** Register a new person and sign in. Gives back the email and the two tokens. */
export async function signedIn(extra: Record<string, unknown> = {}) {
  const email = newEmail();
  const made = await call("POST", "/auth/users/", person(email, extra));
  if (made.status !== 201) throw new Error("could not register: " + JSON.stringify(made.data));
  const tokens = await call("POST", "/auth/jwt/create/", { username: email, password: "Good-pass-2026" });
  return { email, id: made.data.id as number, access: tokens.data.access as string, refresh: tokens.data.refresh as string };
}

/** Register a person, give them roles straight in the test database, and sign in. */
export async function signedInWithRoles(...roles: string[]) {
  const me = await signedIn();
  for (const role of roles) {
    await sql(`INSERT INTO "user_roles" ("user_id", "role_id") SELECT $1, "id" FROM "roles" WHERE "name" = $2`, [me.id, role]);
  }
  return me;
}
