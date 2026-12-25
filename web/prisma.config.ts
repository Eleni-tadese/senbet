import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Tells Prisma where the table design is, where the migration files go,
// and where the database is (the address comes from the .env file).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DATABASE_URL") },
});
