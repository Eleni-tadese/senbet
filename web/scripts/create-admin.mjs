// Creates a new account that is a Super Admin, straight from the terminal
// (no need to register on the website first).
//
//   npm run create-admin -- someone@example.com
//   add  --test  to use the test database (.env.test) instead of the real one (.env)
//
// It asks for the name, gender and password. The password is not shown while you type,
// and only its scrambled form is saved.
import { readFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { parse } from "dotenv";
import pg from "pg";
import { hashPassword } from "../src/server/auth/password.ts";
import { checkNewUser } from "../src/server/auth/register.ts";

const args = process.argv.slice(2);
const useTest = args.includes("--test");
const email = (args.find((a) => !a.startsWith("--")) ?? "").trim().toLowerCase();
const file = useTest ? ".env.test" : ".env";
const stop = (message) => { console.error("\nSTOP: " + message + "\n"); process.exit(1); };

if (!email) stop("Give the email of the new administrator:  npm run create-admin -- someone@example.com");
if (!existsSync(file)) stop(`${file} is missing.`);
const url = parse(readFileSync(file)).DATABASE_URL;
if (!url) stop(`DATABASE_URL is missing in ${file}.`);

// --- asking questions in the terminal (the answer to a hidden question is not shown)
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
let hidden = false;
let question = "";
const write = rl._writeToOutput.bind(rl);
// While a hidden question is open, only the question itself may be written: never the typed letters.
rl._writeToOutput = (text) => {
  if (!hidden) write(text);
  else if (text.includes(question)) write(question);
};
const lines = rl[Symbol.asyncIterator]();
async function ask(text, hide = false) {
  question = text;
  if (process.stdin.isTTY) {
    rl.setPrompt(text); // in a real terminal the question is kept on the line while you correct what you type
    rl.prompt();
  } else {
    process.stdout.write(text); // answers fed in from a file or a test
  }
  hidden = hide;
  const { value } = await lines.next();
  hidden = false;
  if (hide) process.stdout.write("\n");
  return (value ?? "").trim();
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  console.log(`\nDatabase: ${useTest ? "TEST (.env.test)" : "REAL (.env)"}`);
  console.log(`New Super Admin: ${email}\n`);

  const taken = await client.query(`SELECT 1 FROM "users" WHERE "email" = $1 OR "username" = $1`, [email]);
  if (taken.rows.length) stop(`An account with ${email} already exists. To make it an administrator use:  npm run make-admin -- ${email}`);

  const first_name = await ask("First name: ");
  const last_name = await ask("Last name: ");
  const gender = (await ask("Gender (M or F): ")).toUpperCase();
  const password = await ask("Password (not shown while you type): ", true);
  const again = await ask("Password again: ", true);
  if (password !== again) stop("The two passwords are not the same. Nothing was created.");

  // the same checks as the website's register form
  const checked = checkNewUser({ email, username: email, first_name, middle_name: "", last_name, gender, password });
  if ("errors" in checked) {
    stop("Nothing was created:\n" + Object.entries(checked.errors).map(([field, problems]) => `  ${field}: ${problems.join(" ")}`).join("\n"));
  }
  const u = checked.user;

  const role = await client.query(`SELECT "id" FROM "roles" WHERE "name" = 'SuperAdmin'`);
  if (role.rows.length === 0) stop('The role "SuperAdmin" is not in the roles table. Run the migrations first.');

  // the account, its member profile and its role are saved together: all of it, or none of it
  await client.query("BEGIN");
  try {
    const made = await client.query(
      `INSERT INTO "users" ("username", "email", "password", "first_name", "last_name", "gender") VALUES ($1, $2, $3, $4, $5, $6) RETURNING "id"`,
      [u.username, u.email, await hashPassword(u.password), u.firstName, u.lastName, u.gender],
    );
    const id = made.rows[0].id;
    await client.query(`INSERT INTO "member_profiles" ("user_id", "updated_at") VALUES ($1, CURRENT_TIMESTAMP)`, [id]);
    await client.query(`INSERT INTO "user_roles" ("user_id", "role_id") VALUES ($1, $2)`, [id, role.rows[0].id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
  console.log(`\nDONE: ${u.firstName} ${u.lastName} <${u.email}> is created as a Super Admin. Sign in on the website with this email and password.\n`);
} finally {
  rl.close();
  await client.end();
}
