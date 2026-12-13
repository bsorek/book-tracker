import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";

// Reports whether the app can reach its database. Used by the end-to-end tests and after deploys.
export async function GET() {
  await connection();
  const db = await getDb();
  await db.execute(sql`select 1`);
  return Response.json({ status: "ok" });
}
