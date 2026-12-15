# Architecture

The adopted implementation constraints for the book tracker. eh's reviewer reads this file from
the PR's base revision. The approved design it summarizes is in `docs/define/03-architecture.md`,
and the reasons for each choice are in `docs/decisions.md`.

## Shape

- One server-rendered Next.js page with native HTML forms and Server Actions: one adds a title,
  one marks an entry read by its ID. The browser never connects to Postgres.
- The list is read afresh on every request (`await connection()` first), so a refresh on any
  device shows committed changes. No client-side cache of the list.
- One shared list for one reader. No app sign-in; access is the deployment's (see
  `docs/decisions.md`).

## Data

- Postgres is the source of truth, through Drizzle and `getDb()` from `@/db`: Neon when
  `DATABASE_URL` is set, in-process PGlite otherwise (development, tests, the offline sandbox).
- Tables live in `src/db/schema.ts`; migrations are generated into `drizzle/` with
  `npm run db:generate` and never edited. Vercel builds apply them (`npm run vercel-build`).
- Entries have a generated primary key. Titles need not be unique; every update targets an ID,
  never a title.

## Constraints

- Standard Next.js with no Vercel-only features, so the host stays replaceable.
- Builds use webpack, not Turbopack (the offline sandbox cannot bind the port Turbopack needs).
- No build-time downloads (no `next/font/google`). New npm packages need owner approval.
- Server-only database access with the Drizzle query builder; no raw SQL.
- Every control is labelled and works by mouse, touch and keyboard, with visible focus; layouts
  work at phone width.
