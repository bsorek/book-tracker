"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { books } from "@/db/schema";

export type MarkReadState = "idle" | "read" | "not-found" | "unconfirmed";

const MAX_BOOK_ID = BigInt("9223372036854775807");

export async function markRead(_previousState: MarkReadState, formData: FormData): Promise<MarkReadState> {
  const value = formData.get("id");
  if (typeof value !== "string" || !/^[1-9][0-9]{0,18}$/.test(value)) return "not-found";

  const id = BigInt(value);
  if (id > MAX_BOOK_ID) return "not-found";

  try {
    const db = await getDb();
    const [updated] = await db.update(books)
      .set({ isRead: true })
      .where(eq(books.id, id))
      .returning({ id: books.id });

    return updated ? "read" : "not-found";
  } catch {
    return "unconfirmed";
  }
}
