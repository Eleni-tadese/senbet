import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// One shared connection to the database for the whole server.
// (While developing, Next.js reloads files often; keeping the client on
// globalThis stops it from opening a new connection on every reload.)
// (typed loosely on purpose: after a rebuild, what is kept here may be a client from the OLD code)
const globalForPrisma = globalThis as unknown as { prisma?: unknown };

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

// After the table design changes (a new table or column), the database client is rebuilt.
// A client kept from before that change does not know the new tables, so it must not be reused:
// "instanceof" is false for a client that was made by the old version of the code.
const kept = globalForPrisma.prisma;
if (kept && !(kept instanceof PrismaClient)) {
  // close the old client quietly; the new one below takes over
  void (kept as { $disconnect?: () => Promise<void> }).$disconnect?.().catch(() => undefined);
}

export const db: PrismaClient = kept instanceof PrismaClient ? kept : createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
