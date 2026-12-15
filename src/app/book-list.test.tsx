// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb, type Database } from "@/db";
import { books } from "@/db/schema";
import { BookList } from "./book-list";

vi.mock("next/server", () => ({ connection: vi.fn().mockResolvedValue(undefined) }));

describe("BookList", () => {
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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the empty state and the link to the future add section", async () => {
    render(await BookList());

    expect(screen.getByText("No books yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Add your first book" }).getAttribute("href")).toBe("#add-book");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows each entry title once in ascending ID order", async () => {
    await db.insert(books).overridingSystemValue().values([
      { id: BigInt("9007199254740993"), title: "A Wizard of Earthsea" },
      { id: BigInt("9007199254740992"), title: "The Tombs of Atuan" },
    ]);

    render(await BookList());

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "The Tombs of Atuan",
      "A Wizard of Earthsea",
    ]);
    expect(screen.queryByText("No books yet")).toBeNull();
  });

  it("shows an alert and a retry submission when the list query fails", async () => {
    vi.spyOn(db, "select").mockImplementationOnce(() => {
      throw new Error("Database unavailable");
    });

    render(await BookList());

    expect(screen.getByRole("alert").textContent).toBe(
      "Couldn't load your books. Their current statuses aren't available.",
    );
    const retry = screen.getByRole<HTMLButtonElement>("button", { name: "Try loading the list again" });
    expect(retry.type).toBe("submit");
    expect(retry.form?.getAttribute("action")).toBe("/");
    expect(retry.form?.method).toBe("get");
    expect(screen.queryByText("No books yet")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("reads newly inserted rows on the next render", async () => {
    const { rerender } = render(await BookList());
    expect(screen.getByText("No books yet")).toBeTruthy();

    await db.insert(books).values({ title: "The Farthest Shore" });
    rerender(await BookList());

    expect(screen.getByRole("listitem").textContent).toBe("The Farthest Shore");
    expect(screen.queryByText("No books yet")).toBeNull();
  });
});
