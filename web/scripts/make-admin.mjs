// Gives one account the Super Admin role. Needed once, for the very first administrator;
// after that, a Super Admin gives roles to others on the "Users & roles" page.
//
//   npm run make-admin -- someone@example.com            shows who would get the role (changes nothing)
//   $env:CONFIRM = "yes"; npm run make-admin -- someone@example.com     really does it
//   add  --test  to use the test database (.env.test) instead of the real one (.env)
import { readFileSync, existsSync } from "node:fs";
import { parse } from "dotenv";
import pg from "pg";

const args = process.argv.slice(2);
const useTest = args.includes("--test");
const email = (args.find((a) => !a.startsWith("--")) ?? "").trim().toLowerCase();
const file = useTest ? ".env.test" : ".env";
const stop = (message) => { console.error("\nSTOP: " + message + "\n"); process.exit(1); };

if (!email) stop("Give the email of the account:  npm run make-admin -- someone@example.com");
if (!existsSync(file)) stop(`${file} is missing.`);
const url = parse(readFileSync(file)).DATABASE_URL;
if (!url) stop(`DATABASE_URL is missing in ${file}.`);

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const users = await client.query(
    `SELECT u."id", u."email", u."first_name", u."last_name", u."is_active",
            COALESCE(array_agg(r."name") FILTER (WHERE r."name" IS NOT NULL), '{}') AS roles
     FROM "users" u LEFT JOIN "user_roles" ur ON ur."user_id" = u."id" LEFT JOIN "roles" r ON r."id" = ur."role_id"
     WHERE u."email" = $1 GROUP BY u."id"`,
    [email],
  );
  if (users.rows.length === 0) stop(`No account has the email ${email}. Register it on the website first.`);
  const user = users.rows[0];
  console.log(`\nDatabase: ${useTest ? "TEST (.env.test)" : "REAL (.env)"}`);
  console.log(`Account:  ${user.first_name} ${user.last_name} <${user.email}>  (id ${user.id}, ${user.is_active ? "active" : "SWITCHED OFF"})`);
  console.log(`Roles now: ${user.roles.length ? user.roles.join(", ") : "none"}`);

  if (user.roles.includes("SuperAdmin")) { console.log("\nThis account is already a Super Admin. Nothing to do.\n"); process.exit(0); }
  if (!user.is_active) stop("This account is switched off. A switched-off account cannot be an administrator.");

  if (process.env.CONFIRM !== "yes") {
    console.log('\nPREVIEW ONLY. Nothing was changed.');
    console.log('To give this account the Super Admin role, run:');
    console.log('  $env:CONFIRM = "yes"');
    console.log(`  npm run make-admin -- ${email}${useTest ? " --test" : ""}`);
    console.log("  Remove-Item Env:CONFIRM\n");
    process.exit(0);
  }

  const role = await client.query(`SELECT "id" FROM "roles" WHERE "name" = 'SuperAdmin'`);
  if (role.rows.length === 0) stop('The role "SuperAdmin" is not in the roles table. Run the migrations first.');
  await client.query(`INSERT INTO "user_roles" ("user_id", "role_id") VALUES ($1, $2) ON CONFLICT DO NOTHING`, [user.id, role.rows[0].id]);
  console.log("\nDONE: this account is now a Super Admin. Sign out and sign in again on the website.\n");
} finally {
  await client.end();
}
