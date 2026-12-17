import { asc } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import { books } from "@/db/schema";
import { startRequestLog } from "./request-log";
import { BookEntry } from "./book-entry";

export async function BookList() {
  await connection();

  const log = await startRequestLog("loadList");
  let entries;
  try {
    const db = await getDb();
    entries = await db.select().from(books).orderBy(asc(books.id));
  } catch {
    log("db_error");
    return (
      <div className="space-y-3">
        <p role="alert">{"Couldn't load your books. Their current statuses aren't available."}</p>
        <form action="/" method="get">
          <button
            type="submit"
            className="min-h-11 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            Try loading the list again
          </button>
        </form>
      </div>
    );
  }

  log("ok");
  if (entries.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-muted-foreground">No books yet</p>
        <a
          href="#add-book"
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Add your first book
        </a>
      </div>
    );
  }

  return (
    <ul role="list" className="divide-y rounded-md border">
      {entries.map(({ id, title, isRead }) => (
        <BookEntry key={id} id={id.toString()} title={title} isRead={isRead} />
      ))}
    </ul>
  );
}
