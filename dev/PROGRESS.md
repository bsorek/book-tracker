# Repository handoff

The owner and interactive sessions maintain this file. Implementer runs write only their own
`dev/handoffs/NUMBER.md`.

Updated 2026-12-13.

## State

This repository is the H1 walking skeleton for bsorek/craftiq#81: the brief, stack and decisions
are in `docs/brief.md` and `docs/decisions.md`. The template is in place: an empty book tracker
page, a database health check, and passing checks. No story has been implemented yet.

Setup done:

- GitHub repository, Verify CI on pull requests and `main` (passing).
- Vercel project connected to the repository. Pull requests get preview deployments; the first
  preview's `/api/health` returned `{"status":"ok"}`.
- Neon project connected through Neon's Vercel integration (`DATABASE_URL`).
- `creator-harness` label; Project 3 ("book tracker") with every field eh uses;
  `[github].project = 3`. `eh status` reads the empty board.

## Known issues

- Branch protection on `main` that requires Verify is not set up yet. It needs a public repository
  on GitHub's free plan, so the owner decided to make this one public (`docs/decisions.md`). Check
  CI before merging until the protection is on.
- Vercel Authentication protects the `-bensoreks-projects.vercel.app` deployment URLs.
- The Claude implementer's sandbox and a live npm dependency approval are untested here; the
  Codex sandbox passes `./dev/verify.sh` with end-to-end tests skipped.
- Interactive sessions work in their own worktrees on branches, never on `main` in the primary
  checkout.

## Next actions

1. Owner: confirm production `/api/health` returns `{"status":"ok"}`.
2. Owner: record setup time in finding 6 of `docs/decisions.md`.
3. Owner: confirm the H1 pass marks on bsorek/craftiq#81 and choose which implementer agent
   runs first (`[implementer]` in `dev/eh.toml`).
4. Owner: run the brief through `crew.py`, file each story as an issue with the Story template,
   set both estimates, and move the first ones to Ready.
5. Owner: run `eh next` and record each run for the H1 report.
