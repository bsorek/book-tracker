import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DIR = "memory://";
});

describe("getDb", () => {
  it("connects to PGlite and applies migrations when DATABASE_URL is unset", async () => {
    const { getDb } = await import("./index");
    const db = await getDb();
    // Raw results differ by driver; both Neon and PGlite return rows.
    const result = (await db.execute(sql`select 1 as ok`)) as { rows: unknown[] };
    expect(result.rows[0]).toEqual({ ok: 1 });
  });
});
