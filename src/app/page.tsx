import { Suspense } from "react";
import { AddBookForm } from "./add-book-form";
import { BookList } from "./book-list";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-10">
      <h1 className="text-2xl font-semibold">Book tracker</h1>
      <Suspense fallback={<p role="status" className="text-muted-foreground">Loading books…</p>}>
        <BookList />
      </Suspense>
      <AddBookForm />
    </main>
  );
}
