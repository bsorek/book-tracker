import { refresh } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb, type Database } from "@/db";
import { books } from "@/db/schema";
import { addBook } from "./add-book";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));

function submitTitle(title: string) {
  const formData = new FormData();
  formData.set("title", title);
  return addBook("idle", formData);
}

describe("addBook", () => {
  let db: Database;

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", undefined);
    vi.stubEnv("PGLITE_DIR", "memory://");
    try {
      db = await getDb();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  beforeEach(async () => {
    await db.delete(books);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(["", "   "])("rejects the blank title %j without writing", async (title) => {
    expect(await submitTitle(title)).toBe("invalid-title");
    expect(await db.select().from(books)).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("commits exactly one unread row with a trimmed title before confirming", async () => {
    expect(await submitTitle("  The Other Wind  ")).toBe("added");
    expect(await db.select().from(books)).toEqual([
      { id: expect.any(BigInt), title: "The Other Wind", isRead: false },
    ]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("returns an unconfirmed result after a failed insert attempt and never retries it", async () => {
    const insert = vi.spyOn(db, "insert").mockImplementationOnce(() => {
      throw new Error("Connection lost during insert");
    });

    expect(await submitTitle("The Other Wind")).toBe("unconfirmed");
    expect(insert).toHaveBeenCalledExactlyOnceWith(books);
    expect(refresh).not.toHaveBeenCalled();
  });
});
