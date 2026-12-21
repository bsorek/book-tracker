# Book tracker

A small web app for one reader to add books and mark them as read. Coding agents build it through
the Engineering Harness (`eh`) as the H1 walking skeleton experiment (bsorek/craftiq#81). The
brief is `docs/brief.md`; template decisions are in `docs/decisions.md`; agent instructions are
in `AGENTS.md`.

## Develop

Requires Node 24 or later.

```sh
npm ci --ignore-scripts
npx playwright install chromium chromium-headless-shell   # once per machine
npm run dev                                              # http://localhost:3000, PGlite in .data/
./dev/verify.sh                                          # lint, types, tests, build, end to end
```

| Command | What it does |
|---|---|
| `npm run test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | End-to-end tests against the production build (Playwright, desktop and mobile) |
| `npm run db:generate` | Writes a migration in `drizzle/` from `src/db/schema.ts` |
| `npm run db:migrate` | Applies migrations to the Neon database in `DATABASE_URL` |

Without `DATABASE_URL` the app uses PGlite, an in-process Postgres, in `.data/pglite`
(`PGLITE_DIR` overrides it; `memory://` for a throwaway database).

## Owner setup

Steps that need accounts, network access or decisions. Do them once, in order.

1. **GitHub repository.** Create `bsorek/book-tracker` (public), push this repository to it,
   and require the `Verify` check on `main` (branch protection). CI is the only place the
   end-to-end tests run for agent work. If you choose another name, update `[github]` in
   `dev/eh.toml`.
2. **Labels.** Create the `creator-harness` label. Every story carries it.
3. **Board.** Create a Project (v2) for the repository with Status options Backlog, Ready,
   In progress, In review and Done, a `Start date` date field, and the number fields
   `Owner hours (est.)`, `Elapsed days (est.)`, `Agent minutes`, `Owner hours (actual)` and
   `Elapsed days (actual)`. eh records agent time and actuals in them. Set `[github].project`
   in `dev/eh.toml` to its number.
4. **Neon.** Create a Neon project and connect it to Vercel with Neon's Vercel integration,
   which creates a database branch for each preview and sets `DATABASE_URL`.
5. **Vercel.** Import the repository. Vercel runs the `vercel-build` script, which applies
   migrations and then builds with webpack. Check that a PR gets a preview URL and that
   `/api/health` on it returns `{"status":"ok"}`.
6. **eh.** Install eh 0.2 (`eh upgrade` from this checkout uses `[engine]` in `dev/eh.toml`),
   then check `eh status`. Adjust `[sandbox].toolchain_read` if Node or Playwright's browsers
   are installed somewhere else on this machine.

## Running the experiment

1. Run the brief through `crew.py` in craftiq and save the exact stories next to the H1 report.
2. File each story with the Story template: acceptance criteria, must-have flag, dependencies and
   estimates. Move stories to Ready in build order.
3. Run `eh next` (or `eh take NUMBER`). eh implements offline, publishes a draft PR and reviews
   it. Merge when CI and the preview are green.
4. **Comparing agents.** eh selects one implementer per repository. Before a Claude run, set
   `[implementer].agent = "claude"` and, under `[implementer.models.creator-harness]`,
   `provider = "anthropic"` and an Anthropic model (for example `model = "opus"`,
   `effort = "high"`). Switch back for Codex runs. Record which agent built each story. The
   reviewer stays Claude Sonnet unless you decide otherwise; with a Claude implementer, use a
   different model from the reviewer's, or eh refuses the review.
5. After each run, record usage and owner time with `eh report`, plus every intervention and
   escalation, as #81 describes. Codex reports tokens but no cost, so price its runs by hand at
   list API rates. Runs before usage capture was turned on are priced from the agents' session
   logs with `python3 scripts/h1_usage.py --crew-run ../craftiq/runs/RUN > docs/h1-usage.md`.
   Log owner time per sitting in `docs/h1-time-log.md` as you go; the Codex pass was
   reconstructed afterwards in `docs/h1-owner-time.md`.

## Known gaps

- In eh's sandbox `./dev/verify.sh` skips the end-to-end tests (no local port). CI runs them.
- Adding an npm package stops the run for owner approval (`eh resume NUMBER --resolve-deps`).
  The lock step uses `--allow-remote=all` for npm 12 (see `dev/eh.toml`).
- The Claude implementer's sandbox has not yet been exercised on this repository. Watch the
  first Claude run.
- `npm audit` reports moderate issues in drizzle-kit's development-only esbuild. Nothing ships
  to the app.
