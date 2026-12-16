import { asc } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import { books } from "@/db/schema";

export async function BookList() {
  await connection();

  let entries;
  try {
    const db = await getDb();
    entries = await db.select().from(books).orderBy(asc(books.id));
  } catch {
    return (
      <div className="space-y-3">
        <p role="alert">{"Couldn't load your books. Their current statuses aren't available."}</p>
        <form action="/" method="get">
          <button
            type="submit"
            className="min-h-11 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Try loading the list again
          </button>
        </form>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-muted-foreground">No books yet</p>
        <a
          href="#add-book"
          className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Add your first book
        </a>
      </div>
    );
  }

  return (
    <ul role="list" className="divide-y rounded-md border">
      {entries.map(({ id, title, isRead }) => (
        <li key={id} className="flex items-start justify-between gap-3 px-3 py-2">
          <span className="[overflow-wrap:anywhere]">{title}</span>
          <span className="shrink-0 text-sm text-muted-foreground">{isRead ? "Read" : "Unread"}</span>
        </li>
      ))}
    </ul>
  );
}
