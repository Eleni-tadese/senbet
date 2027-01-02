// Runs the API tests against the TEST database only (the address in .env.test).
//   npm run test:api            build, start a private copy of the app, run the tests, stop it
//   npm run test:api -- --no-build   the same, but reuse the last build
//   TEST_FILES="events profile"      run only tests/api/events.test.ts and profile.test.ts (after a network drop)
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parse } from "dotenv";

const PORT = "3101";
const fail = (message) => { console.error("\nSTOP: " + message + "\n"); process.exit(1); };
const host = (url) => { try { return new URL(url).host.replace("-pooler", ""); } catch { return ""; } };

// 1. Safety: the test address must exist and must NOT be the real database.
if (!existsSync(".env.test")) fail("web/.env.test is missing. It must hold the address of the test database.");
const testUrl = parse(readFileSync(".env.test")).DATABASE_URL ?? "";
const realUrl = existsSync(".env") ? parse(readFileSync(".env")).DATABASE_URL ?? "" : "";
if (!host(testUrl)) fail("DATABASE_URL in web/.env.test is not a database address.");
if (host(testUrl) === host(realUrl)) fail("web/.env.test points at the REAL database. Tests never run there.");

// Everything started below gets the test address, never the real one.
const env = {
  ...process.env,
  DATABASE_URL: testUrl,
  AUTH_SECRET: "test-only-secret-test-only-secret-0123456789",
  TEST_BASE_URL: `http://localhost:${PORT}`,
  NODE_ENV: "production",
  // Tests never upload: with these empty the app says "file storage is not set up".
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
  // Tests never send real email: each email is written to a file in this folder, which is removed at the end.
  MAIL_OUTBOX_DIR: mkdtempSync(path.join(tmpdir(), "senbet-test-mail-")),
  SMTP_HOST: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  SITE_URL: "",
};
const node = process.execPath;
const run = (args, label) => {
  console.log(`\n== ${label}`);
  const result = spawnSync(node, args, { env, stdio: "inherit" });
  if (result.status !== 0) fail(`${label} failed.`);
};

// 2. Bring the test database up to date, and build the app.
// A free Neon database sleeps when unused; the first connection wakes it and may time out. Try a few times.
{
  const label = "apply migrations to the test database";
  console.log(`\n== ${label}`);
  let ok = false;
  for (let attempt = 1; attempt <= 4 && !ok; attempt++) {
    const result = spawnSync(node, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { env, encoding: "utf8" });
    const output = (result.stdout ?? "") + (result.stderr ?? "");
    ok = result.status === 0;
    if (ok || !output.includes("P1001")) process.stdout.write(output);
    if (!ok && !output.includes("P1001")) break; // a real problem, not a sleeping database
    if (!ok) { console.log(`   the database did not answer (try ${attempt} of 4); waiting a moment...`); await new Promise((r) => setTimeout(r, 6000)); }
  }
  if (!ok) fail(`${label} failed.`);
}
if (!process.argv.includes("--no-build")) run(["node_modules/next/dist/bin/next", "build"], "build the app");

// 3. Start a private copy of the app on its own port.
console.log(`\n== start the app on port ${PORT}`);
const server = spawn(node, ["node_modules/next/dist/bin/next", "start", "-p", PORT], { env, stdio: ["ignore", "pipe", "pipe"] });
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));
const stop = () => { try { server.kill(); } catch {} try { rmSync(env.MAIL_OUTBOX_DIR, { recursive: true, force: true }); } catch {} };
process.on("exit", stop);

const ready = async () => {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/api/public/registration/`)).ok) return true; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
};
if (!(await ready())) { stop(); fail("the app did not start:\n" + log); }

// 4. Run the tests, then stop the app.
console.log("\n== run the API tests");
const only = (process.env.TEST_FILES ?? "").split(/[\s,]+/).filter(Boolean).map((name) => `tests/api/${name}.test.ts`);
const tests = spawnSync(node, ["--test", "--test-concurrency=1", ...(only.length ? only : ["tests/api/*.test.ts"])], { env, stdio: "inherit" });
stop();
if (tests.status !== 0 && log.trim()) console.log("\n-- app output --\n" + log.slice(-3000));
process.exit(tests.status ?? 1);
