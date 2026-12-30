# Senbet — instructions for the assistant

This file is loaded at the start of every session in this folder. Read it fully before doing
anything.

## What this project is

**Senbet** is a management system for a *Senbet Timhirt Bet* (ሰንበት ትምህርት ቤት), the Sunday
school of an Ethiopian Orthodox Tewahedo parish church. It manages members, grades and
lessons, attendance, exams, service departments, hymns, events, announcements, follow-up of
absent members, and monthly contributions.

The full requirements are in `docs/SENBET_DOCUMENTATION.md`. **Read it before any design
work.** It marks each fact as CONFIRMED, LOCAL or DECIDE. Anything marked DECIDE must be a
setting, never a fixed value in code.

## Where it comes from: Finot

The owner already built **Finot**, a management system for a campus fellowship (Gibi Gubae):
Django backend, React website, Expo phone app, 650 backend tests. Much of Senbet does the
same things (sign-in, roles, attendance, events, groups, materials, exports).

A clean copy of Finot's code is in `reference/finot/`:

| Folder | What it is |
|---|---|
| `reference/finot/backend/` | Django + Django REST backend (Python). Apps: `student`, `course`, `attendance`, `service`, `resources`, `questionanswer`, `donation`, `notifications`, `analytics`, `core` |
| `reference/finot/frontend/` | React + Vite + Tailwind website (TypeScript). Pages in `src/pages`, features in `src/features` |
| `reference/finot/mobile/` | Expo / React Native phone app |
| `reference/finot/docs/` | Finot's own documents (API list, database design, roles) |

Rules for the reference:

- It is **read-only**. Never edit it, never run it, never import from it. It is there to read how something was solved.
- The live Finot project lives elsewhere (`D:\Eleni\project\fnot_local`, `D:\Eleni\project\Finot_Full`, and its websites and database). **Never touch any of those.** Senbet shares nothing with Finot: not the database, not the hosting, not the repo.
- When Senbet is complete, `reference/` is deleted.

Section 10 of the documentation maps each Finot part to its Senbet part, and lists what is
dropped (families, payment slips, year choice) and what is new.

## Decisions already made by the owner (2026-12-24)

1. **Stack**: one **Next.js** app (App Router, TypeScript) running on **Node.js**. Pages and the API (route handlers) live in the same project. No separate backend server.
2. **Database**: a **new PostgreSQL** database (a new Neon project, separate from Finot's) with **Prisma**.
3. **Repo**: a **new GitHub repo** with a fresh history. The Finot repo is left exactly as it is.
4. **Phone app**: website first. The phone app is adapted later, once the API is stable.
5. The name is **Senbet** everywhere: package names, page titles, texts. The word "Finot" must not appear outside `reference/`.

The app is to be created in the folder `web/`.

## Honest scope note

The Django backend cannot be copied into Node.js; its logic has to be **rewritten** in
TypeScript, using the Django code and its tests as the guide. The React website pages can
mostly be carried over into Next.js with changes. Do this module by module, in the build
order of section 10 of the documentation, and write a test for each rule as it is ported.

## How to port one piece

1. Find it in `reference/finot/backend/<app>/` (models, views, permissions, tests) and the matching page in `reference/finot/frontend/src/`.
2. Check the documentation: is it kept, changed or dropped for Senbet?
3. Write the Prisma model, then the route handler, then the page.
4. Port the matching tests (the Finot tests say exactly what each rule is).
5. Type-check, run the tests, commit that one piece.

Rules carried over from Finot (the owner decided them; keep them):

- Nobody, not even an administrator, takes attendance for something that has not started yet.
- An event organiser takes attendance only for events they created.
- The server decides permissions; the screens only hide.
- Dangerous actions use preview first, then confirm.
- Times are Ethiopian time (Africa/Addis_Ababa); texts in Amharic and English (Afaan Oromo ready to add).
- No record of a member, attendance, mark or follow-up case is ever deleted.

## How to work with the owner

- The owner is a beginner and is learning. Give **short plain answers in very simple words**.
- **One small step at a time, and small commits** (one detail per commit). Show **where** each change is written (file and lines) and explain the idea.
- When a step is finished, give the **test**: what to click, what the owner should see.
- Every step ends type-checked and tested. Report results honestly.
- Ask before risky design changes. Read a file before overwriting it.
- **Secrets**: the owner pastes secrets into `.env` files. Never ask for a secret or password in the chat. If one must be shown, mask it as the first 3 characters plus `***`. Never print `DATABASE_URL`.
- **Data**: never delete data unless the owner orders it (preview, verify a backup first, the owner runs the delete). The owner runs database migrations against any real database: give the command.
- **Commands**: use Git Bash syntax for your own commands; for anything long, write a script file. The owner's terminal is **PowerShell**: give PowerShell commands.
- Start local servers only if the owner asks.
- The internet is unstable: retry a failed push several times, then verify with `git ls-remote origin`.
- There is no tablet; skip tablet work.

## Git

- Commits carry **only the owner's name**. Never add a `Co-Authored-By` line, a "Generated with" line, or any mention of an assistant, in commit messages or pull requests.
- Never commit `.env` files, databases, or `node_modules`.
- Work on branch `dev`; move `main` forward only when checks pass.

## Resume here (written 2026-12-26, end of the working day)

Read this first, then the dated notes under "State" for the details.

**Done and working for the owner:** the Next.js app with all screens carried over and renamed to Senbet; register and sign-in; member profile with the Senbet fields, Ethiopian dates and photo (Cloudinary); the first administrator (`create-admin`); the Users & roles admin page; Senbet's 14 roles; grades (levels); academic years; real numbers on the home and about pages. 43 fast tests and 37 API tests pass.

**Plan (the owner agreed to this order).** Steps 1–5 are done:
1. member profile ✔ 2. administrator ✔ 3. Senbet roles ✔ 4. grades and academic year ✔ 5. home page numbers ✔
6. **service departments (ክፍላት) — NEXT**
7. lessons and attendance 8. events and attendance 9. member follow-up (new) 10. exams and promotion (new)
11. hymns and library 12. announcements, contributions, reports 13. clean-up (families, slips, year choice, unused Finot pages) 14. put it online. The phone app comes after.

**To check with the owner at the start of the next session:**
- Was the migration `20261226180000_academic_years` applied to the real database? (Stop the app, `npm run db:migrate`, start the app.) A read-only `npx prisma migrate status` shows it.
- The owner tests each step on the real app and reports; ask how the last tests went (academic year page, home page numbers).

**How a step goes (the routine that has worked):**
1. Read the matching Finot code in `reference/finot/` and the documentation section.
2. Schema change → migration file written offline → pure rules in `web/src/server/…` with `npm test` → routes → `npm run test:api` (applies the migration to the TEST database) → screens → look at them in a browser on the test copy (Playwright, `scripts/test-api.mjs` pattern) → small commits → push `dev`.
3. Give the owner: the migration command (stop app, migrate, start app), where each change is written, and a click-by-click test.
4. Update this file.

## State

- 2026-12-24: documentation written; Finot reference copied in; git started.
- 2026-12-24: the Next.js app exists in `web/` (Next.js 16, React 19, Tailwind 4, TypeScript). It only shows a home page with the name. Type-check and build pass.
- Next.js 16 differs from older versions: read `web/AGENTS.md` and the guides in `web/node_modules/next/dist/docs/` before writing Next.js code.
- Checks for every step, run inside `web/`: `npx tsc --noEmit` and `npm run build`.
- 2026-12-24: all Finot website screens are carried into `web/src/ui/` unchanged (165 files). They still use react-router inside one catch-all page, `web/src/app/[[...slug]]/`. The alias `@/` points to `web/src/ui/`. Styles use Tailwind 3 (`tailwind.config.ts`, `postcss.config.mjs`), `strict` is off in `tsconfig.json` because the screens were written that way.
- The screens call the same API addresses as Finot (`/api/...`, `/auth/...`) on the same site. `web/src/app/api/[...path]/route.ts` and `web/src/app/auth/[...path]/route.ts` answer 404 for everything not built yet. **Plan: build each API route in Next.js with the same address and the same JSON shape as Finot's Django API, so the screens work without changes.** Then change screens for Senbet.
- Not carried over on purpose: Finot's Firebase push worker (it points at Finot's Firebase project). Push notices need a new Senbet Firebase project later.
- 2026-12-24: renamed to Senbet everywhere in `web/` (code, the three text files, storage keys, text key names such as `school_name`, `support_school`, `site_location`). Finot's photos and logo were removed; `web/public/images/photos/photo1-8.jpg` are free Wikimedia Commons photos (credits in `web/public/images/CREDITS.md`), `logo.svg` and `default-avatar.svg` were drawn for this project.
- The school's own details (email, phone, map place, social links) are in `web/src/ui/lib/site.ts`. They are empty until the owner gives them; empty values are not shown.
- Still to reword later: general words from the campus fellowship ("fellowship", "campus", "university", "batch", families) in the text files; they belong to the step where each screen is changed for Senbet. The Afaan Oromo texts written for Senbet need a native review.
- The owner has created the new Neon database; its address is in `web/.env` (never print it).
- 2026-12-25: Prisma **7.10.1** added (not 8: Prisma 8 is a different, cloud-centred tool; stay on 7). Files: `web/prisma.config.ts`, `web/prisma/schema.prisma` (tables `users`, `roles`, `user_roles`, modelled on Finot's `core/models.py`), `web/src/server/db.ts` (the shared client, uses `@prisma/adapter-pg`), generated client in `web/src/generated/prisma/` (not in git; `npm install` rebuilds it).
- Migrations: write the SQL file without touching the database (`npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script`, or `--from-empty` for the first), put it in `web/prisma/migrations/<time>_<name>/migration.sql`, and the **owner** runs `npm run db:migrate`. The first migration also inserts the 8 role names (Finot's names for now).
- 2026-12-25: the owner ran the first migration (tables exist in Neon).
- 2026-12-25: sign-up and sign-in built, same addresses and JSON as Finot: `POST /auth/users/`, `POST /auth/jwt/create/`, `POST /auth/jwt/refresh/`, `GET /auth/users/me/`, `GET /api/public/registration/` (open: a Sunday school visitor applies online). Code: `web/src/server/auth/` (`password.ts` scrypt hashes, `tokens.ts` HS256 with `jose`, access 1 day / refresh 7 days, `users.ts` `currentUser(request)` reads header `JWT <token>`, `register.ts` form checks), `web/src/server/http.ts` (answer helpers). Routes import server code with the alias `@server/`. Emails and usernames are stored in small letters.
- `AUTH_SECRET` (32+ characters) must be in `web/.env`; the owner makes it (command in `web/.env.example`).
- `next.config.ts` has `skipTrailingSlashRedirect: true` because the screens call addresses ending in `/`.
- Tests, two kinds, both run inside `web/`:
  - `npm test`: fast tests of pure server code (`src/server/**/*.test.ts`, Node's built-in runner; test files import with the `.ts` ending). No database.
  - `npm run test:api`: tests of the real API routes (`tests/api/*.test.ts`). The runner `scripts/test-api.mjs` reads the **test database** address from `web/.env.test` (a Neon branch named `test`, made by the owner on 2026-12-25), stops if it is the same database as `.env`, applies migrations to the test database, builds, starts a private copy of the app on port 3101 with that address, runs the tests, stops it. Add `-- --no-build` to reuse the last build. Test accounts use emails ending in `@senbet-test.invalid` and are removed at the end (`tests/api/helpers.ts`).
  - Never run tests, trial sign-ups or migrations against the address in `web/.env` (the real database). The owner runs `npm run db:migrate` there.
- Not built yet in sign-in: a limit on repeated wrong passwords (Finot has throttles in `core/throttles.py`), password reset by email, the user list for admins.
- 2026-12-25: member profile built. Table `member_profiles` (one per user; Senbet's own design from section 3.5 of the documentation, not a copy of Finot's StudentProfile; enum `member_status` LEARNER/MEMBER/AT_RISK/INACTIVE/LEFT). `GET`/`PATCH`/`PUT /api/student/profiles/me/` in `web/src/app/api/student/profiles/me/route.ts`; rules in `web/src/server/members/profile.ts` (only sent fields change, `""` clears, phones normalised to +251…, under 18 needs guardian name and phone, SMS needs a phone, a member cannot change status); JSON shape in `profile-json.ts` (keeps a few Finot keys such as `batch_year: null` only because old screens read them). The profile is created at registration. Profile photo is not built (needs a file storage decision).
- To write a migration offline: copy `schema.prisma` aside before editing, then `npx prisma migrate diff --from-schema <old copy> --to-schema prisma/schema.prisma --script -o prisma/migrations/<time>_<name>/migration.sql`. `npm run test:api` applies it to the test database; the owner applies it to the real one.
- 2026-12-25: the owner applied `20261225120000_member_profiles` to the real database.
- 2026-12-25: profile screens changed to the Senbet fields: `web/src/ui/pages/profile/EditProfile.tsx` (rewritten: no batch, department, dorm or photo upload; adds baptism name, date of birth, school or work, guardian, deacon) and `web/src/ui/pages/dashboard/DashboardProfile.tsx`. `AuthUserProfile` in `web/src/ui/types/index.ts` has the new fields (`member_status` holds LEARNER etc.; the old `status: 'active'` stays for other screens). Checked in a browser against the test database.
- To look at a signed-in screen yourself: start the private test copy the way `scripts/test-api.mjs` does, register a `@senbet-test.invalid` account through the API, put the two tokens in `localStorage` (`access_token`, `refresh_token`), then open the page with Playwright.
- 2026-12-25: Ethiopian calendar. `web/src/ui/lib/ethiopianDate.ts` (`toEthiopian`, `toGregorianIso`, `formatEthiopian(iso, lang)`, month names in en/am/om; tested against known feast dates) and the date box `web/src/ui/components/ui/EthiopianDateField.tsx` (day, month, year selects; gives the server `YYYY-MM-DD`). **Rule: the database and API always keep international dates; people type and see Ethiopian dates.** Used so far only on the profile screens; about 28 other places in `src/ui` still show international dates and get the same treatment when their screens are reached.
- 2026-12-25: left menu (`web/src/ui/components/dashboard/DashboardSidebar.tsx`) and overview (`pages/dashboard/DashboardOverview.tsx`): Family removed (card, panel, menu item, the `getMyFamily` call), the admin links to Families and Register students (slips) removed, labels changed (My lessons, Service departments, Contributions). The family and slip pages and routes still exist, unlinked; they are deleted in the clean-up step.
- 2026-12-25: file storage is **Cloudinary** (owner's choice), a new account for Senbet, not Finot's. Code: `web/src/server/files/storage.ts` (signed upload and delete through Cloudinary's REST API with `fetch`, no SDK; `storageReady()`, `storeImage(file, folder)`, `removeImage(storeId)`, `avatarUrl(url)`), `photo-rules.ts` (JPG/PNG/WebP, at most 5 MB). Settings in `web/.env`: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (the owner adds them). Profile photo: columns `photo_url`, `photo_store_id` on `member_profiles` (migration `20261225180000_profile_photo`); `PATCH /api/student/profiles/me/` takes the file `profile_image`, checks the whole form before uploading, removes the old photo afterwards. The test runner blanks the three settings, so tests can never upload; the real upload path is therefore **not tested automatically** and must be tried by the owner.
- 2026-12-25: the owner added a Cloudinary key named `senbet` (same account as other projects, own folder `senbet/`), applied the photo migration; upload and delete were verified with a one-pixel test picture.
- Lesson learned: the real database address in `.env` is Neon's *pooled* one and the free database sleeps. The first command after a pause often fails with P1001 (retry), and one migration was left half-recorded (fixed with `npx prisma migrate resolve --rolled-back <name>` then `npm run db:migrate`). `npx prisma migrate status` and a read-only query are fine for diagnosis; changing commands stay with the owner.
- Lesson learned: the owner once replaced the whole `.env` when adding lines. When asking for new settings, say clearly to add them at the END and keep the other lines; check the file's line names and lengths afterwards (never print values).
- 2026-12-25: first administrator and the Users & roles API. `npm run make-admin -- <email>` (`web/scripts/make-admin.mjs`): previews by default, changes only with `CONFIRM=yes`, `--test` uses `.env.test`. Gate for protected routes: `requireUser(request, ...roleNames)` in `web/src/server/auth/guard.ts`. Routes under `web/src/app/api/admin-console/`: `overview/` (real people counts, zeros for unbuilt parts), `roles/`, `users/` (pages of 20, `?search`, `?role`, `?status`, `?gender`), `users/filters/` (empty), `users/[id]/` GET and PATCH (switch on/off, name, gender, roles via `roles` / `add_role` / `remove_role`). Rules in `web/src/server/admin/role-rules.ts`: nobody removes their own Super Admin role or switches themselves off; one Super Admin must remain. `pageWindow(request)` in `http.ts` gives the DRF-style `{count,next,previous,results}`. Dynamic route params are a Promise in Next.js 16 (`context.params`).
- Admin screen clean-up done: campus filters removed from `UsersPage.tsx` (gender and status remain), the Django admin link removed. Still Finot-shaped in the admin menu: Sub-admins, Academic year, Departments, Donations, Messages, Export; they answer 404 until built.
- `npm run create-admin -- <email>` (`web/scripts/create-admin.mjs`): creates a NEW account as Super Admin from the terminal, like Django's createsuperuser (asks name, gender and a hidden password; same checks as the register form; `--test` for the test database). The owner prefers this to registering first. Tested with piped answers; the hidden typing itself could not be tested here (no real terminal).
- 2026-12-25: the owner created the administrator account with `create-admin` (a separate email; the owner's own account is an ordinary member). It works.
- 2026-12-26: Senbet's own roles (migration `20261226090000_senbet_roles`, data only). Names in the `roles` table: SuperAdmin, Chairperson, Secretary, EducationHead, Teacher, HymnLeader, MemberAffairs, DepartmentHead, EventOrganizer, CommunicationOfficer, Counselor, Treasurer, Auditor, ParishViewer. Renamed from Finot (holders kept): ServiceAdmin→DepartmentHead, CourseCoordinator→EducationHead, EventManager→EventOrganizer, QACounselor→Counselor, QAModerator→CommunicationOfficer. Removed: Student (everyone is a member without a role row), FamilyAdmin. Labels and order: `web/src/server/admin/role-rules.ts` (`ROLE_LABELS`, `ROLE_ORDER`); texts `role_<Name>` and `role_desc_<Name>` in the three locale files. The screens still use Finot's internal front-end names (`service_admin`, `QA_counselor`, `Course_coordinator`…); `web/src/ui/features/auth/roles.ts` maps the new role names onto them, and new roles get new front names (`hymn_leader`, `member_affairs`, `treasurer`…). Only SuperAdmin opens the admin console so far; what Chairperson, Secretary, Treasurer, Auditor, ParishViewer, HymnLeader and MemberAffairs may do is decided when their parts are built.
- 2026-12-26: the owner applied the roles migration. Bug found by the owner and fixed: the dashboard route in `web/src/ui/routes/AppRoutes.tsx` had Finot's fixed list of allowed roles, so a person holding only a new role (Teacher…) was sent to the landing page after sign-in. The dashboard now needs only a sign-in (`<ProtectedRoute />`, `allowedRoles` is optional); pages inside still ask for a role where needed. **When adding or renaming roles, sign in through the real form with each role and check where the person lands** (script pattern: register, insert the role in the test database, fill `#email`/`#password`, check the address).
- 2026-12-26: grades (plan step 4). Table `levels` (name, `name_am`, kind PRESCHOOL/GRADE/COURSE, `position`, `is_active`; never deleted, only switched off) seeded with Pre-school A/B and Grade 1–12 (migration `20261226140000_levels`); `member_profiles.level_id` is the member's current level. Rules: `web/src/server/education/levels.ts` (`checkLevel`, `levelJson`, `levelBrief`, `LEVEL_MANAGERS` = SuperAdmin, EducationHead). Routes: `GET /api/levels/` (active, any signed-in person), `GET/POST /api/admin-console/levels/`, `PATCH /api/admin-console/levels/[id]/`; `PATCH /api/admin-console/users/[id]/` takes `level` (id or null); `GET …/users/?level=<id>|none`. A member cannot change their own level. Screens: `LevelsPage.tsx` at `/dashboard/admin/grades` (replaces Departments in the menu; the old Departments page and route still exist, unlinked), grade select and grade filter in `UsersPage.tsx`, grade on the member's profile. `web/src/ui/lib/levels.ts` has `levelName(level, lang)`. **Note: a Next.js route file may export only the handlers (GET, POST…); shared constants live in `src/server/`.** A history of which level a member was in each year comes with exams and promotion (plan step 10).
- Test helpers: things other than accounts made by tests are named with `TEST_PREFIX` (`zz-test-…`, `newName()`), and `cleanUp()` removes them.
- 2026-12-26: the owner applied the levels migration (verified read-only: 14 rows). The Grades page still showed "No levels yet": most likely the running dev server kept a database client made before `prisma generate`, which did not know the new table. `web/src/server/db.ts` now reuses the kept client only when it is an instance of the current `PrismaClient` class. **After every schema change tell the owner to stop and start `npm run dev`.** Not reproduced directly (could not sign in to the owner's running app); if it happens again, look at the terminal output of `npm run dev` for the error.
- 2026-12-26: academic years. Table `academic_years` (Ethiopian `year` number, `start_date`, `end_date`, `is_current`; a partial unique index allows only one current year; never deleted), seeded with 2019 = 2026-09-11 to 2027-09-11 as current (migration `20261226180000_academic_years`). Rules `web/src/server/education/years.ts` (`checkYear`, `yearJson`, `YEAR_MANAGERS` = SuperAdmin, EducationHead; a year is made current, never un-made directly). Routes: `GET /api/academic-years/current/`, `GET/POST /api/admin-console/academic-years/`, `PATCH …/[id]/`. Screen `AcademicYearsPage.tsx` at `/dashboard/admin/year` (Finot's rollover page `AcademicYearPage.tsx` is no longer routed). Tests use year numbers 2150 and later.
- 2026-12-26: public numbers (plan step 5). `GET /api/public/overview/` (`web/src/app/api/public/overview/route.ts`, no sign-in, counts only): `stats { members, levels, teachers, service_departments, events }` and `groups: []`. Members = active accounts whose member status is not LEFT; `service_departments` and `events` answer 0 until those parts exist, and `groups` will carry the service departments for the about page. `LiveStats.tsx` and `AboutPage.tsx` use the new names (Finot's families, graduates and public questions are gone). No migration.
- Waiting on the owner: `npm run db:migrate` for `20261226180000_academic_years` (stop the app first, start it after), if not yet done.
- 2026-12-27: plan step 6a, service departments, done and tested (42 API tests, screens checked in a browser on the test database). Tables `service_departments` (name, `name_am`, summary, description, position, `is_active`, `head_id`) and `department_members` (person, department, `joined_on`, `left_on`; unique pair; a person may serve in several; not used by any route yet) with the 13 starting departments of section 4.2 (migration `20261227090000_service_departments`). Rules `web/src/server/departments/rules.ts` (`checkDepartment`, `departmentJson`, `DEPARTMENT_MANAGERS` = SuperAdmin, Chairperson), `head-role.ts` (`syncHeadRole`: whoever leads at least one department holds the DepartmentHead role, nobody else), `queries.ts`. Routes: `GET /api/departments/`, `GET/POST /api/admin-console/service-departments/`, `PATCH …/[id]/` (field `head` = user id or null). The public overview counts departments and lists the active ones in `groups` (name, `name_am`, summary). Screen `ServiceDepartmentsPage.tsx` at `/dashboard/admin/groups` (Finot's `ServiceGroupsAdminPage.tsx` is no longer routed); the about page shows the departments.
- The owner's network: database connections fail when the owner's VPN is in a certain state (2026-12-27: `ECONNRESET` on both databases until the VPN was changed). If both databases fail while GitHub works, ask about the VPN before anything else. `scripts/test-api.mjs` retries the migration step 4 times.
- Never `print()` Amharic from Python on this console (cp1252): it throws and stops the script half way. Write files, do not print them.
- 2026-12-27: the owner applied the service departments migration; the page works for the owner.
- 2026-12-27: plan step 6b, serving in a department, done and tested (56 fast tests, 48 API tests, the whole flow walked through in a browser on the test database). The owner chose "both": a member may ask and a leader answers, and a leader may add a person directly. `department_members` got `status` (enum `serving_status`: REQUESTED, SERVING, DECLINED, LEFT) and `note` (migration `20261227150000_serving_status`). Rules `web/src/server/departments/serving.ts` (`onRequest`, `onCancel`, `onLeave`, `onAdd`, `onDecision`, `canManage`: the department's own leader, SuperAdmin, Chairperson; leading another department is not enough); helpers `access.ts`. Routes: `GET /api/departments/` now also gives `my_status`, `can_manage` and, to managers only, `waiting`; `POST`/`DELETE /api/departments/[id]/request/`; `POST …/leave/`; `GET`/`POST …/members/`; `PATCH …/members/[userId]/` (`action`: accept, decline, remove); `GET …/candidates/?search=` (2+ letters, 10 names, no contact details); `GET /api/service/groups/my-membership/` (the departments I serve in; the dashboard card reads it). An unanswered request that is taken back is deleted; leaving or being removed keeps the row with `left_on`. A department's leader sees the phone number and grade of its people. Screens: `web/src/ui/features/departments/` (`MyDepartmentsPage.tsx` at `/dashboard/service`, `DepartmentPeoplePage.tsx` at `/dashboard/departments/:id/people`, `api.ts`); a People button on the admin page; the separate leader menu item is gone. Finot's `DashboardService.tsx`, `ServiceGroupDetail.tsx`, `ManageAgeglotDashboard.tsx` and the selection (three ranked choices) feature are no longer linked.
- When checking a page right after a save in Playwright, wait for the reload (about 7 s on the test database), or the old list is read.
- 2026-12-28: the owner applied the serving migration. The owner asked for **smaller steps, pushed quickly** ("do small push little and come fast"): keep each turn to one small thing, commit and push, give a short report.
- 2026-12-29: plan step 6c, department picture. Columns `photo_url`, `photo_store_id` on `service_departments` (migration `20261228090000_department_photo`). `PATCH /api/admin-console/service-departments/[id]/` now reads a form too: file `photo` (JPG/PNG/WebP, 5 MB, stored in Cloudinary folder `senbet/departments`, old one removed), `photo=""` removes it; in a form `is_active` arrives as text. `cardUrl()` in `storage.ts` gives an 800x450 version; `departmentJson` and the public overview send it as `photo`. Screens: file box in the admin form (the picture is sent in a second request after the text), picture on the member cards and the about page. 49 API tests pass; **the screens of this small part were type-checked and built but not looked at in a browser, and a real upload was not tried** (tests never upload).
- Sessions on the owner's machine sometimes end while a long command runs (a test run was killed twice). After such a break: check `git status`, kill anything listening on port 3101, and run the command again.
- 2026-12-29: **owner's rule: every upload in the system uses drag and drop, not only "choose file".** The shared box is `web/src/ui/components/ui/FileDrop.tsx` (`value`, `onChange`, `accept`, `maxMb`, `currentUrl`, `hint`; export `PICTURE_KINDS`): drag a file onto it or click it; it checks kind and size at once, previews a picture, has a remove button. Used for the profile photo and the department picture. Use it for every future upload (hymn audio, lesson materials, library files).
- The owner's administrator account works (the owner found the password again). There is still no way to set a new password for an existing account and no "forgot password" by email; a `set-password` terminal command was offered and not asked for.
- 2026-12-29: plan step 7a, subjects. Tables `subjects` (name, `name_am`, position, `is_active`; never deleted) and `level_subjects` (pairs: this subject is taught in this level), seeded with the 8 subject areas of section 5.2, each in every GRADE level except Church history not in Grade 1, none in pre-school (migration `20261229090000_subjects`). Rules `web/src/server/education/subjects.ts` (`checkSubject`, `subjectJson`, `SUBJECT_MANAGERS` = SuperAdmin, EducationHead; `levels` sent is the whole list and replaces the old one). Routes: `GET /api/subjects/?level=`, `GET/POST /api/admin-console/subjects/`, `PATCH …/[id]/`. Screen `SubjectsPage.tsx` at `/dashboard/admin/subjects` (the admin menu item "Lessons" became "Subjects"; Finot's `CoursesAdminPage.tsx` is no longer linked). 60 fast tests, 52 API tests, page checked in a browser on the test database.
- 2026-12-29: the owner asked why the backend was Django. It is not: Senbet's backend is the Next.js route handlers in `web/src/app/api/` and `web/src/app/auth/` (Node.js, TypeScript, Prisma). The confusion came from Finot's Python code sitting in the repository as `reference/finot/`. **`reference/` is now in `.gitignore` and no longer in git** (removed from tracking with `git rm --cached`; older commits still contain it). It stays on this computer as a guide; the same code is in `D:\Eleni\project\Finot_Full`. When explaining work, say "the API, written in Node.js" and avoid mentioning Django or Finot's file names to the owner.
- 2026-12-29: home hero headline is now the full Amharic name `ሰንበት ትምህርት ቤት` (no "Welcome to", no underline), in the font `font-ethiopic` (Noto Serif Ethiopic, added in `tailwind.config.ts` and `global.css`), in every language.
- 2026-12-29: plan step 7b, teachers. Table `teaching_assignments` (`year_id`, `level_id`, `subject_id` or null = the whole level, `teacher_id`; two partial unique indexes stop the same assignment twice) (migration `20261229150000_teaching_assignments`). Rules `web/src/server/education/teaching.ts` (`checkTeaching`, `teachingJson`, `TEACHING_MANAGERS` = SuperAdmin, EducationHead) and `teacher-role.ts` (`syncTeacherRole`: a person with at least one assignment in the CURRENT year holds the Teacher role, nobody else; so a Teacher role given by hand disappears when that person's last assignment is removed). The subject must be taught in the level (`level_subjects`); level and person must be active. Routes: `GET/POST /api/admin-console/teaching/` (`?year=`; default current year), `DELETE …/[id]/` (a real delete: an assignment is a plan, lessons will keep the teacher themselves), `GET /api/teaching/mine/`. Screen `TeachersPage.tsx` at `/dashboard/admin/teachers` (one box per level). 63 fast tests, 55 API tests, page checked in a browser on the test database.
- When the current academic year changes, nothing yet re-syncs Teacher roles for people who taught only in the old year; do that when a year is made current (in the academic-years PATCH) or note it for step 10.
- 2026-12-30: the owner asked that the teacher picker show people to choose from, not only a search box. `UserPicker` got `suggestRole` and `suggestLabel`: with nothing typed it lists the people who hold that role (up to 50), and typing searches everybody. The Teachers page uses `suggestRole="Teacher"`. **Rule changed to match:** the Teacher role is now only GIVEN automatically (with a first assignment, `giveTeacherRole` in `teacher-role.ts`) and never taken away automatically; the administrator gives it by hand in Users & roles to people who may teach, and they stay in the list between assignments. (This replaces the earlier `syncTeacherRole`, and the note above about re-syncing when the year changes no longer applies.) **Owner's preference: where a person is picked, show a ready list of likely people first; do not make the owner type to find them.** Use `suggestRole` in future pickers (for example department heads, hymn leaders).
- 2026-12-30: plan step 7c, lessons. Table `lessons` (`year_id` = the school year the date falls in, `level_id`, `subject_id` or null = general lesson, `date`, `start_time` "HH:MM" optional, `topic`, `note`, `teacher_id` kept on the lesson, `status` PLANNED/TAUGHT/SKIPPED) (migration `20261230090000_lessons`). Rules `web/src/server/education/lessons.ts`: `checkLesson` (a lesson cannot be TAUGHT before its day; "today" is counted in Ethiopia, UTC+3: `todayInEthiopia`), `mayTeach` (managers SuperAdmin and EducationHead always; a teacher for a level they have as a whole, or for the very subject they were given; the Teacher role alone is not enough), `maySeeLevel` (managers, teachers of the level, members whose own level it is). Routes: `GET /api/lessons/?level=` (each row has `can_edit`), `POST /api/lessons/`, `GET/PATCH/DELETE /api/lessons/[id]/` (level cannot be changed; only a PLANNED lesson can be deleted; the day must fall inside a school year). Screens in `web/src/ui/features/lessons/`: `MyClassesPage.tsx` at `/dashboard/teaching` (menu item "My classes" for the Teacher role), `LevelLessonsPage.tsx` at `/dashboard/lessons/:id` (teachers add, edit, mark taught/skipped; members read), a Lessons link in each box of the admin Teachers page. Test lessons have a topic starting with the test prefix. 69 fast tests, 60 API tests, the teacher flow walked through in a browser on the test database.
- Also 2026-12-30: the department leader picker lists the current department heads first (`suggestRole="DepartmentHead"`).
- In a bash heredoc with a quoted delimiter (`<<'EOF'`) backslashes are kept as typed: write regular expressions with single backslashes (`\d`), not doubled.
- Waiting on the owner: stop the app, `npm run db:migrate` (applies everything still waiting, up to `20261230090000_lessons`), start the app.
- 2026-12-30: **owner's rule: every inside page has a Back arrow.** One shared `web/src/ui/components/ui/BackButton.tsx` (goes to the page you came from; if the page was opened directly, one step up in the address, else `home`). `DashboardLayout.tsx` shows it above every dashboard page except the start pages `/dashboard` and `/dashboard/admin`; `MainLayout.tsx` shows it on the short public form pages (sign in, register, forgot password, donate). So a new dashboard page gets its Back arrow by itself: do NOT add a separate back link inside a page (the own links of Edit Profile and the department People page were removed). Some old Finot pages that are not yet rebuilt still carry their own arrow as well.
- Next step: 7d, lesson attendance: table `lesson_attendance` (lesson, member, status PRESENT/LATE/EXCUSED/ABSENT, note, recorded by, time); the teacher takes it for a lesson of their level whose day has come (never a future lesson; the list is the members whose `level_id` is that level and who are active); saving is one request with the whole list; changing later is allowed and logged by `recorded_at`. Then 7e the member's "My lessons" (their grade's lessons, link from the left menu) and their own attendance history; then the absence follow-up (plan step 9) builds on it.
- Open questions for the Sunday school committee are in section 11 of the documentation. Until they are answered, use the starting values in the documentation and keep them as settings.

Keep this "State" section up to date at the end of each working session.
