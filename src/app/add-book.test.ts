import { headers } from "next/headers";
import { refresh } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb, type Database } from "@/db";
import { books } from "@/db/schema";
import { captureLog, driverError } from "./request-log.test-utils";
import { addBook } from "./add-book";

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-request-id": "test-request" })),
}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

function submitTitle(title: string) {
  const formData = new FormData();
  formData.set("title", title);
  return addBook("idle", formData);
}

describe("addBook", () => {
  let db: Database;
  let expectLog: ReturnType<typeof captureLog>;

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
    expectLog = captureLog();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(["", "   "])("rejects the blank title %j without writing", async (title) => {
    expect(await submitTitle(title)).toBe("invalid-title");
    expectLog("addBook", "invalid");
    expect(await db.select().from(books)).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("generates a request ID when the header is absent", async () => {
    vi.mocked(headers).mockResolvedValueOnce(new Headers());
    await submitTitle("The Other Wind");
    expectLog("addBook", "ok", expect.stringMatching(/^[0-9a-f-]{36}$/));
  });

  it("commits exactly one unread row with a trimmed title before confirming", async () => {
    expect(await submitTitle("  The Other Wind  ")).toBe("added");
    expect(await db.select().from(books)).toEqual([
      { id: expect.any(BigInt), title: "The Other Wind", isRead: false },
    ]);
    expect(refresh).toHaveBeenCalledOnce();
    expectLog("addBook", "ok");
  });

  it("returns an unconfirmed result after a failed insert attempt and never retries it", async () => {
    const insert = vi.spyOn(db, "insert").mockImplementationOnce(() => {
      throw driverError;
    });

    expect(await submitTitle("The Other Wind")).toBe("unconfirmed");
    expect(insert).toHaveBeenCalledExactlyOnceWith(books);
    expectLog("addBook", "db_error");
    expect(refresh).not.toHaveBeenCalled();
  });
});
