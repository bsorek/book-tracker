"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addBook } from "./add-book";

export function AddBookForm() {
  const [state, formAction, pending] = useActionState(addBook, "idle");
  const invalidTitle = !pending && state === "invalid-title";

  return (
    <section id="add-book" aria-labelledby="add-book-heading">
      <h2 id="add-book-heading" className="text-lg font-semibold">Add a book</h2>
      <form action={formAction} className="mt-3">
        <Label htmlFor="book-title">Book title</Label>
        <Input
          id="book-title"
          name="title"
          type="text"
          className="mt-2 min-h-11"
          aria-invalid={invalidTitle || undefined}
          aria-describedby={invalidTitle ? "book-title-error" : undefined}
        />
        {invalidTitle && (
          <p id="book-title-error" role="alert" className="mt-2 text-sm text-destructive">
            {"Enter a book title. Spaces alone don't count."}
          </p>
        )}
        <Button type="submit" disabled={pending} className="mt-3 min-h-11 px-4">
          Add book
        </Button>
      </form>
      <p role="status" className="text-sm not-empty:mt-3">
        {!pending && state === "added" ? "Book added." : null}
      </p>
      {!pending && state === "unconfirmed" && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {"Couldn't confirm the change. Refresh to check before trying again."}
        </p>
      )}
    </section>
  );
}
