# Personal book tracker

This is the H1 brief. It adapts `examples/book-tracker.md` in bsorek/craftiq to the platform's
target stack, by owner decision on 2026-12-13: the product is unchanged, but books are stored in
Postgres instead of the browser's local storage, and the app is a Next.js app on Vercel instead
of plain HTML and JavaScript on a static host.

Build a small web app for one reader to add books and mark them as read. Keep it usable by
keyboard and on mobile. There is no sign-in. Store books in the app's database so they persist
across devices and browsers.

For the bug-fixing handoff, consider this reported behavior from an earlier prototype: two books
with the same title could both be marked read at once.

## Original brief

> Build a small browser app for one reader to add books and mark them as read.
> Use plain HTML and JavaScript with local storage. Keep it usable by keyboard
> and on mobile. There is no sign-in or backend. Release it on a static host.
>
> For the bug-fixing handoff, consider this reported behavior from an earlier
> prototype: two books with the same title could both be marked read at once.
