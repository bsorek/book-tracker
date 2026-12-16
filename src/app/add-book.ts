"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import { books } from "@/db/schema";

export type AddBookState = "idle" | "invalid-title" | "unconfirmed" | "added";

export async function addBook(_previousState: AddBookState, formData: FormData): Promise<AddBookState> {
  const value = formData.get("title");
  const title = typeof value === "string" ? value.trim() : "";
  if (!title) return "invalid-title";

  try {
    const db = await getDb();
    await db.insert(books).values({ title });
  } catch {
    return "unconfirmed";
  }

  refresh();
  return "added";
}
