// The one shared database connection for the whole app.
// Import it like this:  import { db } from "@/lib/db";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

/** Open the SQLite database (path from DATABASE_URL in .env.local). */
function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local.");
  }
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

// In development Next.js reloads files often; keep a single client on globalThis
// so we don't open a new database connection on every reload.
const globalForDb = globalThis as unknown as { db?: PrismaClient };

/** The database client. Use it everywhere: db.user.findMany(...), db.donation.create(...), etc. */
export const db = globalForDb.db ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.db = db;
}
