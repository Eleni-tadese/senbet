# Senbet web app

One Next.js project that holds both the screens and the API.

## Folders

| Folder | What is in it |
|---|---|
| `src/ui/` | The screens (React). They decide what to show for each page address |
| `src/app/` | Next.js entry points: one page that hosts the screens, and the API routes (`api/`, `auth/`) |
| `src/server/` | Code that runs only on the server: database client, sign-in, helpers |
| `prisma/` | The table design (`schema.prisma`) and the migration files |
| `public/` | Pictures |

## First time

1. `npm install`
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `AUTH_SECRET`.
3. `npm run db:migrate` creates the tables.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the app at http://localhost:3000 |
| `npm test` | Run the fast tests (no database) |
| `npm run test:api` | Run the API tests against the test database (`.env.test`), never the real one |
| `npx tsc --noEmit` | Type-check |
| `npm run build` | Build for production |
| `npm run db:migrate` | Apply new migration files to the database |
| `npm run create-admin -- someone@example.com` | Create a new Super Admin account from the terminal (asks the name and a hidden password) |
| `npm run make-admin -- someone@example.com` | Show who would become Super Admin; with `$env:CONFIRM = "yes"` really do it |
