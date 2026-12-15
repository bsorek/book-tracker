// Drizzle table definitions. Every table the app uses is declared here.
// After changing this file, run `npm run db:generate` and commit the new migration in drizzle/.
import { bigint, boolean, pgTable, text } from "drizzle-orm/pg-core";

export const books = pgTable("books", {
  id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  isRead: boolean("is_read").notNull().default(false),
});
