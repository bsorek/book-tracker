"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { books } from "@/db/schema";
import { startRequestLog } from "./request-log";

export type MarkReadState = "idle" | "read" | "not-found" | "unconfirmed";

const MAX_BOOK_ID = BigInt("9223372036854775807");

export async function markRead(_previousState: MarkReadState, formData: FormData): Promise<MarkReadState> {
  const log = await startRequestLog("markRead");
  const value = formData.get("id");
  const id = typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value) ? BigInt(value) : null;
  if (id === null || id > MAX_BOOK_ID) {
    log("invalid");
    return "not-found";
  }

  try {
    const db = await getDb();
    const [updated] = await db.update(books)
      .set({ isRead: true })
      .where(eq(books.id, id))
      .returning({ id: books.id });

    log(updated ? "ok" : "not_found");
    return updated ? "read" : "not-found";
  } catch {
    log("db_error");
    return "unconfirmed";
  }
}
