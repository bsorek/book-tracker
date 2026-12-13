<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Book tracker

A small web app for one reader to track books, built by coding agents through the Engineering
Harness (`eh`) as the H1 walking skeleton experiment (bsorek/craftiq#81). The product brief is
`docs/brief.md`. Each story is a GitHub issue with acceptance criteria. Stack and setup decisions
are in `docs/decisions.md`.

## Stack

- Next.js 16 App Router with Cache Components, React 19, TypeScript. Builds use webpack
  (`next build --webpack`); do not switch to Turbopack (see `docs/decisions.md`).
- Tailwind CSS 4 through PostCSS, with shadcn/ui components in `src/components/ui/`.
- Postgres through Drizzle ORM. `DATABASE_URL` selects Neon in previews and production. Without
  it, `src/db/index.ts` uses PGlite, an in-process Postgres, so development and tests need no
  database server.
- Vitest for unit and component tests, Playwright for end-to-end tests.

## Work offline

`eh` runs implementers in a sandbox with no network, not even a local port, and no credentials.

- `./dev/verify.sh` must pass before you report a story verified. In the sandbox it skips the
  end-to-end tests because they need a local port; CI runs them. Still write and update them.
- You cannot install packages, run `npx shadcn add` or reach Neon. To add an npm package, add it
  to `package.json` and report `needs_dependencies` with `manifest` set to `package.json`; the owner
  approves it and the run resumes. Prefer what is already installed. The shadcn/ui components
  present are listed in `src/components/ui/`; write new ones by hand in the same style if needed.
- Do not use `next/font/google` or anything else that downloads at build time.

## Code conventions

- Server data access goes through `getDb()` from `@/db`. Use the Drizzle query builder, not raw
  SQL, so the code works the same on Neon and PGlite.
- Tables live in `src/db/schema.ts`. After changing it, run `npm run db:generate` and commit the
  new migration in `drizzle/`. Never edit a generated migration. `./dev/verify.sh` checks that
  migrations match the schema.
- A route or page that reads the database calls `await connection()` from `next/server` first,
  so it runs at request time and is not prerendered during the build.
- Prefer Server Components and Server Actions. Use Client Components only for interactivity.
- Keyboard and mobile use are requirements in the brief: label every control, keep a visible
  focus state, and check layouts at phone width.

## Tests

- Each acceptance criterion has a test. Put logic and component behavior in Vitest tests next to
  the code (`*.test.ts`, `*.test.tsx`); component tests start with `// @vitest-environment jsdom`
  and use Testing Library. Cover each story's main flow with a Playwright test in `e2e/`.
- Unit tests that touch the database set `PGLITE_DIR=memory://` and unset `DATABASE_URL`, as
  `src/db/index.test.ts` does.

## Workflow

- Commit each verified step with a message that references the issue number.
- Steps that need network access, credentials, live services or an owner decision are owner
  steps. List them under remaining gaps; they never block reporting a verified implementation.
- Write your handoff to `dev/handoffs/NUMBER.md` as the controller instructs. Do not edit
  `dev/PROGRESS.md`; the owner maintains it.
- When a story is ambiguous, implement the narrowest reading that meets its acceptance criteria
  and record the question in the handoff.
