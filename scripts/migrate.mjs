// Applies drizzle/ migrations to the Neon database in DATABASE_URL. Vercel runs it before
// each build, so every preview's database branch matches its code. Skips cleanly when there
// are no migrations yet or no DATABASE_URL (local builds use PGlite, which migrates itself).
import { existsSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("migrate: DATABASE_URL is not set; skipping.");
} else if (!existsSync("drizzle/meta/_journal.json")) {
  console.log("migrate: no migrations yet; skipping.");
} else {
  const pool = new Pool({ connectionString: url });
  await migrate(drizzle({ client: pool }), { migrationsFolder: "drizzle" });
  await pool.end();
  console.log("migrate: done.");
}
