// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { asc } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb, type Database } from "@/db";
import { books } from "@/db/schema";
import { captureLog, driverError } from "./request-log.test-utils";
import { BookList } from "./book-list";
import * as markReadAction from "./mark-read";

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-request-id": "test-request" })),
}));
vi.mock("next/server", () => ({ connection: vi.fn().mockResolvedValue(undefined) }));

describe("BookList", () => {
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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the empty state and the link to add a book", async () => {
    const user = userEvent.setup();
    render(await BookList());

    expect(screen.getByText("No books yet")).toBeTruthy();
    const add = screen.getByRole("link", { name: "Add your first book" });
    expect(add.getAttribute("href")).toBe("#add-book");
    await user.tab();
    expect(document.activeElement).toBe(add);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows each entry title once in ascending ID order", async () => {
    await db.insert(books).overridingSystemValue().values([
      { id: BigInt("9007199254740993"), title: "A Wizard of Earthsea", isRead: true },
      { id: BigInt("9007199254740992"), title: "The Tombs of Atuan" },
    ]);

    render(await BookList());

    expectLog("loadList", "ok");
    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first).getByText("Entry 9007199254740992")).toBeTruthy();
    expect(within(first).getByText("The Tombs of Atuan")).toBeTruthy();
    expect(within(first).getByText("Unread")).toBeTruthy();
    expect(within(first).getByRole("button", { name: "Mark as read (entry 9007199254740992)" })).toBeTruthy();
    expect(within(second).getByText("Entry 9007199254740993")).toBeTruthy();
    expect(within(second).getByText("A Wizard of Earthsea")).toBeTruthy();
    expect(within(second).getByText("Read")).toBeTruthy();
    expect(within(second).queryByRole("button")).toBeNull();
    expect(screen.queryByText("No books yet")).toBeNull();
  });

  it("shows an alert and a retry submission when the list query fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(db, "select").mockImplementationOnce(() => {
      throw driverError;
    });

    render(await BookList());

    expect(screen.getByRole("alert").textContent).toBe(
      "Couldn't load your books. Their current statuses aren't available.",
    );
    expectLog("loadList", "db_error");
    const retry = screen.getByRole<HTMLButtonElement>("button", { name: "Try loading the list again" });
    expect(retry.type).toBe("submit");
    expect(retry.form?.getAttribute("action")).toBe("/");
    expect(retry.form?.method).toBe("get");
    await user.tab();
    expect(document.activeElement).toBe(retry);
    expect(screen.queryByText("No books yet")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("reads newly inserted rows on the next render", async () => {
    const { rerender } = render(await BookList());
    expect(screen.getByText("No books yet")).toBeTruthy();

    await db.insert(books).values({ title: "The Farthest Shore" });
    rerender(await BookList());

    expect(within(screen.getByRole("listitem")).getByText("The Farthest Shore")).toBeTruthy();
    expect(screen.queryByText("No books yet")).toBeNull();
  });

  async function insertCopies() {
    const title = "Tehanu";
    const first = { id: BigInt("9007199254740992"), title, isRead: false };
    const second = { id: BigInt("9007199254740993"), title, isRead: false };
    await db.insert(books).overridingSystemValue().values([first, second]);
    return { first, second };
  }

  it("submits only the selected copy's ID, focuses Read, and leaves the other copy actionable after reloading", async () => {
    const { first, second } = await insertCopies();
    const markRead = markReadAction.markRead;
    const submission = Promise.withResolvers<void>();
    const action = vi.spyOn(markReadAction, "markRead").mockImplementationOnce(async (state, formData) => {
      await submission.promise;
      return markRead(state, formData);
    });
    const user = userEvent.setup();
    const { unmount } = render(await BookList());
    const [otherEntry, selectedEntry] = screen.getAllByRole("listitem");

    await user.tab();
    expect(document.activeElement).toBe(within(otherEntry).getByRole("button"));
    await user.tab();
    const submit = within(selectedEntry).getByRole<HTMLButtonElement>(
      "button", { name: `Mark as read (entry ${second.id})` },
    );
    expect(document.activeElement).toBe(submit);
    await user.keyboard("{Enter}");

    expect(submit.disabled).toBe(true);
    expect(within(selectedEntry).getByText("Unread", { exact: true })).toBeTruthy();
    expect(within(selectedEntry).queryByText("Read", { exact: true })).toBeNull();
    await act(async () => submission.resolve());

    const read = await within(selectedEntry).findByText("Read", { exact: true });
    expect(document.activeElement).toBe(read);
    expect(within(selectedEntry).queryByRole("button")).toBeNull();
    expect(action).toHaveBeenCalledOnce();
    expect(Array.from(action.mock.calls[0][1].entries())).toEqual([["id", second.id.toString()]]);
    expect(await db.select().from(books).orderBy(asc(books.id))).toEqual([first, { ...second, isRead: true }]);

    unmount();
    render(await BookList());
    const [otherAfterReload, selectedAfterReload] = screen.getAllByRole("listitem");
    expect(within(otherAfterReload).getByText(`Entry ${first.id}`)).toBeTruthy();
    expect(within(otherAfterReload).getByText("Unread", { exact: true })).toBeTruthy();
    expect(within(otherAfterReload).getByRole("button", { name: `Mark as read (entry ${first.id})` })).toBeTruthy();
    expect(within(selectedAfterReload).getByText(`Entry ${second.id}`)).toBeTruthy();
    expect(within(selectedAfterReload).getByText("Read", { exact: true })).toBeTruthy();
    expect(within(selectedAfterReload).queryByRole("button")).toBeNull();
  });

  it.each(["ok", "not_found", "db_error"])("logs one %s result for a valid ID", async (outcome) => {
    const { first } = await insertCopies();
    const formData = new FormData();
    formData.set("id", outcome === "not_found" ? "1" : first.id.toString());
    if (outcome === "db_error") {
      vi.spyOn(db, "update").mockImplementationOnce(() => {
        throw driverError;
      });
    }

    await markReadAction.markRead("idle", formData);
    expectLog("markRead", outcome);
  });

  it("can mark the same copy again without toggling either copy", async () => {
    const { first, second } = await insertCopies();
    const formData = new FormData();
    formData.set("id", second.id.toString());

    expect(await markReadAction.markRead("idle", formData)).toBe("read");
    expect(await markReadAction.markRead("idle", formData)).toBe("read");
    expect(await db.select().from(books).orderBy(asc(books.id))).toEqual([first, { ...second, isRead: true }]);
  });

  it.each(["", "0", "-1", "1.5", "1e3", "9223372036854775808", "Tehanu"])(
    "rejects the invalid ID %j before attempting to update",
    async (id) => {
      const { first, second } = await insertCopies();
      const update = vi.spyOn(db, "update");
      const formData = new FormData();
      formData.set("id", id);

      expect(await markReadAction.markRead("idle", formData)).toBe("not-found");
      expect(update).not.toHaveBeenCalled();
      expectLog("markRead", "invalid");
      expect(await db.select().from(books).orderBy(asc(books.id))).toEqual([first, second]);
    },
  );

  it.each(["-1", "9223372036854775807"])("shows refresh guidance for unavailable ID %s", async (id) => {
    const { first, second } = await insertCopies();
    const user = userEvent.setup();
    render(await BookList());
    const submit = screen.getByRole<HTMLButtonElement>("button", { name: `Mark as read (entry ${second.id})` });
    (submit.form?.elements.namedItem("id") as HTMLInputElement).value = id;

    await user.click(submit);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "That book couldn't be found. Refresh the list before choosing a copy.",
    );
    expect(await db.select().from(books).orderBy(asc(books.id))).toEqual([first, second]);
    expect(screen.queryByText("Read", { exact: true })).toBeNull();
  });

  it("shows an unconfirmed result after a failed update attempt and keeps the entry unread", async () => {
    const { first, second } = await insertCopies();
    const update = vi.spyOn(db, "update").mockImplementationOnce(() => {
      throw driverError;
    });
    const user = userEvent.setup();
    render(await BookList());
    const submit = screen.getByRole("button", { name: `Mark as read (entry ${second.id})` });

    await user.click(submit);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Couldn't confirm the change. Refresh to check before trying again.",
    );
    expect(screen.queryByText("Read", { exact: true })).toBeNull();
    expect(screen.getAllByText("Unread", { exact: true })).toHaveLength(2);
    expect(update).toHaveBeenCalledExactlyOnceWith(books);
    expect(await db.select().from(books).orderBy(asc(books.id))).toEqual([first, second]);
  });
});
