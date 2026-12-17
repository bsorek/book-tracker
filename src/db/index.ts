import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

const migrationsFolder = path.join(process.cwd(), "drizzle");
// Next.js can load separate copies of this module for pages and Server Actions.
const dbGlobal = globalThis as typeof globalThis & { bookTrackerDb?: Promise<Database> };

// DATABASE_URL selects Neon (previews and production). Without it the app uses PGlite, an
// in-process Postgres, so development, tests and the offline sandbox need no database server.
// PGLITE_DIR is a data directory, or "memory://" for a fresh database per process.
export function getDb(): Promise<Database> {
  dbGlobal.bookTrackerDb ??= process.env.DATABASE_URL
    ? neonDatabase(process.env.DATABASE_URL)
    : pgliteDatabase();
  return dbGlobal.bookTrackerDb;
}

async function neonDatabase(url: string): Promise<Database> {
  const { Pool } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-serverless");
  // Neon migrations run before the build (scripts/migrate.mjs), not at request time.
  return drizzle({ client: new Pool({ connectionString: url }), schema }) as unknown as Database;
}

async function pgliteDatabase(): Promise<Database> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle({ client: new PGlite(process.env.PGLITE_DIR ?? ".data/pglite"), schema });
  if (existsSync(path.join(migrationsFolder, "meta/_journal.json"))) {
    await migrate(db, { migrationsFolder });
  }
  return db as unknown as Database;
}
