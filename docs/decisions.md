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
