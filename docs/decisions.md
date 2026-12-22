# Template decisions

Setup decisions for the H1 walking skeleton (bsorek/craftiq#81). The H1 report links here.
Template created 2026-12-13 with Node 26, npm 12, Next.js 16.5 and eh 0.2.0.

| Decision | Choice | Why |
|---|---|---|
| Stack | Next.js, TypeScript, Tailwind with shadcn/ui, Postgres, Playwright | The platform's target stack (craftiq `docs/proposals/product-success-platform.md`). The brief was adapted to it (`docs/brief.md`). |
| ORM | Drizzle | Tests and the offline sandbox can use PGlite, an in-process Postgres, through the same Drizzle API as Neon. `drizzle-kit generate` writes migrations without a database. Prisma downloads a query engine at install and needs a database server or extra setup for offline tests. |
| Database outside Neon | PGlite (`PGLITE_DIR`, default `.data/pglite`, `memory://` in tests) | No database server for development, tests, CI or the sandbox. |
| Neon driver | `@neondatabase/serverless` Pool (`drizzle-orm/neon-serverless`) | Supports transactions, unlike the HTTP driver. |
| Migrations | `drizzle/`, applied by `scripts/migrate.mjs` in Vercel's `vercel-build`, and automatically for PGlite | Each preview's Neon branch matches its code before the build. |
| Bundler | webpack (`--webpack`) for dev and build, Tailwind through PostCSS | Turbopack runs CSS loaders in a helper process reached over a local port, which eh's offline sandbox blocks. Using webpack everywhere keeps the sandbox, CI and Vercel builds identical. |
| Fonts | System font stack | `next/font/google` downloads fonts at build time. |
| UI tests | Vitest with Testing Library and jsdom offline; Playwright end to end in CI | The sandbox blocks all networking, including loopback, so no app server can run in it. `dev/verify.sh` skips Playwright when it cannot open a local port and says so. CI runs everything. |
| npm script shell | `.npmrc` sets `script-shell=/bin/sh` | npm puts every parent directory's `node_modules/.bin` on PATH. The sandbox denies those directories, and Node's spawn stops at the first permission error instead of trying the next PATH entry. An absolute shell avoids the lookup. |
| Install scripts | Denied for esbuild and fsevents (`allowScripts` in `package.json`) | npm 12 blocks install scripts unless allowed; eh installs with `--ignore-scripts`. Neither package needs its script. |
| Issue label | `creator-harness` on every story | eh accepts only its two harness labels. With `[review].paths = ["*"]` every PR gets an independent review, because review rounds are an H1 measure. |
| Access | No sign-in, so anyone with a preview link can read and change the list | The brief has no sign-in. Acceptable for an experiment; revisit before real users. |
| Visibility | Public | Branch protection that requires Verify needs a public repository on the free plan. |
| Implementer | Codex first; a Claude run later for comparison | eh selects one implementer agent per repository (finding 4 below), so the two run in turn. |

## eh findings from setting up the template

Recorded for the H1 report's "eh gaps" section.

1. eh's offline sandbox blocks loopback, so web end-to-end tests and Turbopack builds cannot run
   in `./dev/verify.sh` under eh. CI is the only end-to-end gate.
2. Node reads `/System/Library/OpenSSL/openssl.cnf` at startup; the sandbox denied it until
   `toolchain_read` allowed it.
3. The npm lock command in craftiq's README fails under npm 12's default `allow-remote=none` for
   packages with bundled dependencies. `dev/eh.toml` adds `--allow-remote=all`.
4. eh selects one implementer agent per repository, so comparing Codex and Claude means switching
   `[implementer]` between runs.
5. eh's issue labels are fixed to `engineering-harness` and `creator-harness`.
6. Setting up a product repository is manual, and nothing in eh or the roadmap automates it yet.
   The owner did these steps by hand for H1:
   - created the Neon project (name, region, no add-ons);
   - created the GitHub repository and pushed the template;
   - imported it into Vercel and set the build command (`npm run vercel-build`), the install
     command (`npm ci --ignore-scripts`), Node 24.x and the function region;
   - connected Neon to Vercel with a database branch for each preview, and checked that
     `DATABASE_URL` is set for Production and Preview;
   - created the `creator-harness` label and the Project board, and set `[github].project` in
     `dev/eh.toml`;
   - checked `/api/health` and a test PR's preview.

   Account sign-up, billing and granting Vercel and Neon access to GitHub need the owner. The
   rest could be scripted through the GitHub, Vercel and Neon APIs. Choosing the region and the
   names needed judgment. The repository was made public because GitHub refuses branch protection
   that requires `Verify` on a private repository on the free plan (HTTP 403), and without it
   nothing stops merging a red PR.
   Owner time spent on setup: about 2 hours (estimated). Creators in stage 3 will not do this by
   hand, so a provisioning issue belongs in stage 3 planning.
7. eh sets `TMPDIR` to `.venv/eh-tmp` inside the issue worktree. Playwright writes transpiled
   test files there, and ESLint linted them, so the first run of #6 (2026-12-15) failed the
   controller's `./dev/verify.sh` after the implementer reported it verified. The repository now
   ignores `.venv/**` in `eslint.config.mjs`. Any repository tool that scans the worktree without
   honoring `.gitignore` can hit the same files.
8. eh records agent usage only when the agent's argv asks for machine-readable output: `--json`
   for Codex and `--output-format json` for the Claude reviewer (the Claude implementer launch
   adds it itself). This repository's argv had neither, nothing warned, and `eh report` showed
   no usage for the whole Codex pass (#5 to #9). `dev/eh.toml` now passes both flags. The Codex
   pass was recovered from the agents' session logs with `scripts/h1_usage.py` into
   `docs/h1-usage.md`: about 2.71 USD at list API rates for the build, 3.27 USD with Define.
   `eh report` also never converts tokens to USD; it only sums the cost an agent reports, and
   Codex reports none, so Codex runs stay without a cost even with `--json`.
9. The implementer model was not held constant during the Codex pass. The session logs show
   gpt-6.2-sol for most runs, gpt-6.2-astra for the #6 fix run on 2026-12-16 and gpt-6.3-astra
   for #9. The primary checkout's `dev/eh.toml` holds an uncommitted change to gpt-6.3-astra,
   which matches #9. The H1 report must name the model per run, and later runs should commit
   model changes before they start.
10. Preview databases ran out on 2026-12-20. Neon's Vercel integration makes a database branch
    for every git branch that gets a preview, and nothing removed them: GitHub kept merged
    branches (automatic deletion was off) and the integration deletes a Neon branch only when
    its git branch goes. After about ten PRs Neon refused new branches ("Branch limit reached").
    The preview for #18 then ran without a working database, and the app showed only "Couldn't
    load your books" and could not add one; the logs say `db_error` and nothing more, by BT-06's
    design. The owner deleted Neon branches, and the repository now deletes head branches on
    merge, with the merged branches removed. After the cleanup the owner added books on #18's
    preview and on production (2026-12-20). Every test runs on PGlite, so nothing before a
    preview exercises the Neon path. Stage 3 provisioning must clean up preview databases, and
    a preview that has no database should say so rather than look like an app defect.
11. Operations work reached the product owner as owner steps. Crew's BT-06 tells "you" (the
    reader) to enable backups, verify a restore and test a failure alert, and the filing rule
    puts every step that needs network access, credentials, live services or an owner decision
    under `### Owner steps`. The rule sorts steps by what the sandbox cannot do, not by who
    should decide, so #9's owner steps mix one product question (who may open the list) with
    database backups, restores, log alerts and log checks. The owner, acting as product owner,
    could not tell what the access policy meant or how to do the rest (2026-12-21). Only two
    of the five steps need the product owner: the access question, asked in plain words
    ("Should anyone with the link see and change your list, or only you after signing in?"),
    and a look at production on both devices. The rest is operator work that an agent with
    Neon and Vercel credentials, or later the platform, should do and record. Until then the
    product owner carries it, and it counts as harness friction, not product-owner time. On
    2026-12-21 production (`book-tracker-ten-liard.vercel.app`) answered `/` and
    `/api/health` with 200 and no sign-in, so it is open to anyone with the URL until the
    access question is answered. BT-04's owner checks (desktop pointer and keyboard, on-screen
    keyboard, phone by touch, cross-device record) were done by the owner at the time and
    passed. bsorek/craftiq#159 separates product decisions from operator actions in issues.
12. Define sized operations for a production service, not for a sample app. Crew made backups,
    a test restore, a failure alert and a log check part of a must-have story (BT-06) for a
    one-reader, two-device reading list. H1 tests whether crew and eh take a brief to a working
    product, so on 2026-12-21 the owner put BT-06's remaining owner steps out of scope for H1:
    the `db_error` alert and its test, and the production log check. The two-device check and a
    test restore were done (the restore by an interactive session with the Neon CLI, evidence on
    #9; the Free plan keeps 6 hours of restore history). The access policy stays open until the
    app holds a real reading list; production is open to anyone with the URL until then. H1's
    "stories passing" measure scores BT-06 on the deployed app's behaviour, not on these
    steps. Define should scale non-functional requirements to what the product is for.

## Define-to-Build handoff findings

Recorded for the H1 report. The approved crew run (`runs/brief-n_35k0p_` in bsorek/craftiq) is
kept unchanged in `docs/define/`: the five stage drafts, the brief and the UX mockup. The backlog
is `docs/define/05-stories.md`. Its stories were filed on 2026-12-15 as #5 to #9 with `eh file`.
Every change from crew's wording is listed here with the reason.

### Changes to every filed story

- **Format.** Crew wrote each story as a table row. Each issue uses the Story template: an
  "As the reader" outcome, scope bullets, `### Owner steps`, Given/When/Then criteria marked
  "Tested." or naming the Playwright test that covers them, `## Dependencies`, estimates and
  verification. Why: eh and the implementer read that template, and AGENTS.md requires a test for
  each criterion.
- **Titles** add the crew ID, for example "Open the shared list (BT-01)", so the issues trace
  back to `docs/define/05-stories.md`.
- **Must-have: yes** for all five. Crew scoped the backlog as the full one-reader release and
  marked nothing optional.
- **Dependencies** are listed under `## Dependencies`, which eh reads, and as GitHub "blocked by"
  links: #6 on #5, #7 on #6, #8 on #7, #9 on #8.
- **Estimates** (owner hours, elapsed days) were not in the crew output. They are mine, for the
  owner's review, merge and owner steps: #5 0.5 h and 1 day, #6 0.5 h and 1 day, #7 0.75 h and
  1 day, #8 1.5 h and 1 day, #9 3 h and 2 days.
- **Exact messages** come from crew's architecture and UX drafts (`03-architecture.md`,
  `04-ux.md`), such as "Enter a book title. Spaces alone don't count." The stories describe the
  messages but do not quote them, and the implementer should not have to guess the copy.

### Story by story

| Crew story | Issue | Change | Why |
|---|---|---|---|
| BT-01 Open the shared list | #5 | The table definition from `03-architecture.md` (identity `id`, `title`, `is_read`) is written into the issue. "Serve on Vercel", "pooled TLS connection" and "Preview uses separate test data and credentials" became a note that the template already provides them, plus one owner step: check the preview shows its own data. The empty state links to `#add-book`, which #6 creates. The no-cache check is a unit test, not an end-to-end test. | The template's Neon pool and per-preview Neon branches already meet those criteria, and only the owner can see a preview. The issue names the anchor so the two stories meet. A Playwright test cannot insert rows behind the page before #6 adds the form. |
| BT-02 Add a book once | #6 | The add section has only a title field. Crew's "Refreshing another browser" became a Playwright test with two browser contexts. | The mockup's optional author field is one of the richer details the stories defer (see below). The sandbox cannot use a second real browser. |
| BT-03 Mark the intended copy as read | #7 | The accessible name is given as an example, "Mark entry 42 as read". The `id` must be validated as a positive integer, and an invalid `id` shows the not-found message. | Crew asked for the entry number in the name and for a validated ID without giving a format. |
| BT-04 Verify the handoff on phone and desktop | #8 | Crew had the implementer do the mouse, keyboard, touch and preview cross-device checks by hand. Those are now owner steps on the preview, with fictional titles, and the record of IDs and states goes in a PR comment. The implementer writes Playwright tests for each: pointer only, keyboard only with visible focus, a 375 px touch viewport with no horizontal scroll and a long title, and two browser contexts for the cross-device duplicate-title check. | The offline implementer has no phone, no on-screen keyboard and no preview access. The tests give CI the same coverage. |
| BT-05 Prepare the two-attempt record | not filed | Left out of the backlog, by owner decision. | The record is a form for the reader after release, not app code. |
| BT-06 Release the recoverable shared list | #9 | The implementer part is structured logs (`operation`, `requestId`, `durationMs`, `outcome`, with `db_error` for alerting, never titles, bodies or connection strings) and a check that credentials stay server-only. Owner steps: the access decision and gate check, the production migration and two-device check, backups and a test restore, the repeated-failure alert and its test, and the production log check. "Apply the production migration before promoting the matching build" is noted as already done by `vercel-build`. The dependency on BT-05 was dropped. The "access decision before personal use" dependency is the first owner step. | Backups, restores, alerts, access gates and production checks need credentials, live services or an owner decision. `scripts/migrate.mjs` already runs before each Vercel build. BT-05 was not filed. |
| BT-07 Review the first two handoffs | not filed | Left out of the backlog, by owner decision. | It is the owner's review after release, not a build task. |

### Findings for crew and eh

1. Crew's backlog does not separate implementer work from owner work. BT-04 asks "the
   implementer" to check real devices and the preview, BT-06 mixes code with backups, restore,
   alerts and access setup, and BT-07 is entirely the owner's. Filing needed a manual rewrite
   into owner steps and testable criteria.
2. Crew writes stories as a table, not in the repository's Story template, and names no tests.
   The conversion was manual.
3. Crew's mockup and stories disagree on how to tell copies apart. The mockup shows an optional
   author, the added time and the read date. `05-stories.md` keeps the entry number from the
   architecture and defers those details. The issues follow the stories.
4. Crew's output has no estimates, so the board estimates are an interactive session's guesses.
5. `eh file` worked with this repository's Story template. The batch was kept outside the
   repository and filed with `EH_NO_UPDATE=1` from a worktree, so the primary checkout was not
   pulled. `eh file` does not create GitHub "blocked by" links or set the estimate fields; both
   were set with `gh` afterwards.
