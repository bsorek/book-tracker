# H1 time log (Claude pass and later runs)

One line per sitting, written when the sitting ends. Local time (UTC+2). The Codex pass was
reconstructed afterwards in `docs/h1-owner-time.md`; this log replaces that for later runs.

Buckets:

- **setup**: one-time repository, hosting and board work.
- **product**: product owner work: Define review, filing stories, starting runs, testing
  previews, reviewing and merging.
- **friction**: work in this repository caused by the harness or infrastructure: failed runs,
  workarounds, recovery.
- **harness-dev**: changes to craftiq or `eh`. Not build time; logged so it is visible.
- **admin**: experiment bookkeeping, such as measures, reports and this log.

Also log every **help** event (a person edits code, rewrites an item to unblock it, or debugs,
including through an interactive agent session outside `eh`) and every **intervention**
(anything else done to get a run through), with the issue.

| Date | Start | End | Bucket | Issue | Help or intervention | What |
|---|---|---|---|---|---|---|
| 2026-12-22 | 09:10 | 09:25 | product | #5 | | Example: tested the preview, merged |
