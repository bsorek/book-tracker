"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import { books } from "@/db/schema";
import { startRequestLog } from "./request-log";

export type AddBookState = "idle" | "invalid-title" | "unconfirmed" | "added";

export async function addBook(_previousState: AddBookState, formData: FormData): Promise<AddBookState> {
  const log = await startRequestLog("addBook");
  const value = formData.get("title");
  const title = typeof value === "string" ? value.trim() : "";
  if (!title) {
    log("invalid");
    return "invalid-title";
  }

  try {
    const db = await getDb();
    await db.insert(books).values({ title });
  } catch {
    log("db_error");
    return "unconfirmed";
  }

  refresh();
  log("ok");
  return "added";
}
