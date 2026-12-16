import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { books } from "./schema";

beforeAll(() => {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DIR = "memory://";
});

describe("getDb", () => {
  it("shares one database across separate module instances", async () => {
    const first = await import("./index");
    vi.resetModules();
    const second = await import("./index");

    expect(second.getDb).not.toBe(first.getDb);
    const [firstDb, secondDb] = await Promise.all([first.getDb(), second.getDb()]);
    expect(firstDb === secondDb).toBe(true);
  });

  it("connects to PGlite and applies migrations when DATABASE_URL is unset", async () => {
    const { getDb } = await import("./index");
    const db = await getDb();
    // Raw results differ by driver; both Neon and PGlite return rows.
    const result = (await db.execute(sql`select 1 as ok`)) as { rows: unknown[] };
    expect(result.rows[0]).toEqual({ ok: 1 });
  });

  it("migrates books with generated IDs, unread defaults, and duplicate titles", async () => {
    const { getDb } = await import("./index");
    const db = await getDb();
    const title = "A Wizard of Earthsea";

    const entries = await db.insert(books).values([{ title }, { title }]).returning();

    expect(entries).toEqual([
      { id: BigInt(1), title, isRead: false },
      { id: BigInt(2), title, isRead: false },
    ]);
  });
});
