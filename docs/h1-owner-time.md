# H1 owner time: reconstruction (Codex pass)

Rebuilt on 2026-12-21 from recorded evidence, not memory, and corrected by the owner the same
day:

- the owner's messages in interactive Claude Code sessions (craftiq and book-tracker);
- `eh` run events (`book-tracker-eh-worktrees/dev/eh-runs`, `craftiq-eh-worktrees/dev/eh-runs`);
- PRs, issues, comments and merges in both repositories;
- crew.py run files (`craftiq/runs/`);
- the owner's statement that each manual preview test took about 5 minutes.

Times are local (UTC+2). A "sitting" is a run of recorded activity with no gap over 30 minutes.
Its length is first to last event plus 5 minutes. That is a **lower bound**: reading, consoles
(Vercel, Neon, GitHub) and thinking between events leave no trace. Where a split inside a sitting
is a guess, it says so.

## Summary

| Bucket | Recorded (approx.) | Counts toward | Notes |
|---|---|---|---|
| Setup (one-time) | 2.7 h | H1 build, reported on its own | Repository, Vercel, Neon, board. `docs/decisions.md` estimated 2 h; the recorded sittings give 2.7 h |
| Product owner work | 2.6 h | H1 build time, compared in H1.5 | Define review 1.3 h; build gates 1.3 h, including about 25 min of manual tests |
| Harness friction in book-tracker | 3.8 h | H1 build, reported as `eh` immaturity | Define tooling 1.0 h, `eh` runs 2.1 h, Neon branch limit 0.7 h |
| Harness development (craftiq) | 3.8 h | Not the build. Noted only | eh-v0.2.0 to v0.2.2, crew models, #150, #154, #121, #90 |
| Experiment admin | 0.8 h | Not the build | Pass marks, cost recovery, this reconstruction |

Elapsed time:

- **Setup:** Sunday 2026-12-13.
- **Define:** crew run Monday 14th 15:27 to 16:20; backlog approved and filed Tuesday 15th 14:08.
- **Build:** first `eh take` Tuesday 15th 15:24 to the last merge (#17) Friday 18th 00:22:
  **57 hours elapsed for 25.7 agent minutes.**

## Human help per issue (for the pass mark)

"Human help" means a person edits code, rewrites an item to unblock it, or debugs. Escalations
and merge approvals don't count. The calls are the owner's (2026-12-21).

| Issue | What happened | Call | Why |
|---|---|---|---|
| #5 BT-01 | The take published PR #11, then the review step failed: `eh` looked for docs at craftiq's paths (#150). An interactive session added `docs/architecture.md` and PR template text (PR #12); the review was rerun and the branch updated. | **Not help, but an intervention** | Nothing in the story or its code was touched. The fix was repository layout for `eh`. |
| #6 BT-02 | 1. The take failed verification: ESLint linted `eh`'s `.venv` scratch files; an interactive session added the ignore (PR #13), then resume published PR #14. 2. The interactive Claude session merged main into the branch to clear a conflict. CI then failed the add-book end-to-end test. The session reproduced the failure, found the cause (the page and the Server Action opened separate databases) and wrote the fix instructions. `eh resume --fix` refused a published PR (eh-v0.2.0; #154 filed that day), so the session gave the owner a `codex exec` command with those instructions. The owner ran it at 13:32 on the 16th (Codex used its default model, gpt-6.2-astra). The session then verified, committed and pushed the fix and posted the note. | **Help** | Codex wrote the code, but the debugging happened outside `eh`: an owner-run session found the cause and dictated the fix, and the owner ran the agent by hand. H1 asks whether agents build through `eh`. |
| #7 BT-03 | Two starts failed within a minute: `eh` was run from the wrong directory. The third published PR #15. | **Not help** | Operator error and `eh` usability, no change to the item or code. |
| #8 BT-04 | Clean: published, reviewed, merged in 18 minutes. | **Not help** | |
| #9 BT-06 | Clean run. The preview test failed because Neon's branch limit was reached; the owner deleted Neon branches and retested. Owner steps (access, backups, alert, logs) still open. | **Not help** | An infrastructure limit, not the item or code. |

**4 of 5 items finished without help, 80%: pass** (70% or more). #5 decided it: counted as help,
the result would have been 3 of 5, 60%, narrow the scope.

## Waiting on the owner

| Issue | `eh` started | Ready for the owner | Merged | Start to merge | Agent minutes |
|---|---|---|---|---|---|
| #5 | Tue 15:24 | Tue 19:14 (after the harness fixes) | Tue 19:22 | 4.0 h | 4.9 |
| #6 | Tue 20:16 | Wed 13:36 (after the CI fix) | Wed 16:34 | 20.3 h | 5.5, plus the manual Codex fix |
| #7 | Wed 17:16 | Wed 17:35 | Wed 23:14 | 6.0 h | 5.1 |
| #8 | Wed 23:14 | Wed 23:20 | Wed 23:32 | 0.3 h | 5.9 |
| #9 | Wed 23:33 | Wed 23:37 | Fri 00:22 | 24.8 h | 4.3 |

When the owner was at the keyboard, a gate took minutes (#8: 18 minutes from start to merge).
Otherwise the work waited hours to a day for the owner to come back. The agents' total working
time was under half an hour of the 57 hours. **Elapsed time is set by human gates and attention,
not by agents.** Each story has three gates (start, test the preview, merge), and the owner has to
remember to come back for each one.

## Sittings

| # | When | Length | What happened | Bucket |
|---|---|---|---|---|
| S1 | Sun 13, 10:42 to 11:15 | 38 m | Sandbox questions, #138 and #139 filed, #140 and #141 | Harness dev |
| S2 | Sun 13, 12:43 to 14:05 | 87 m | To about 13:31: eh-v0.2.0 release, Verify fix (#143, #144), #145, #146. After: experiment repository files, stack decision on #81, Neon project | Harness dev 50 m (guess), setup 35 m |
| (gap) | Sun 13, 14:05 to 16:43 | none | Unrelated work (owner, 2026-12-21) | Not counted |
| S3 | Sun 13, 15:27 to 15:51 | 29 m | Automation question; setup finding (PR #1) | Setup |
| S4 | Sun 13, 16:43 to 18:15 | 97 m | Health check, label, board, PRs #1 to #4, public repository, branch protection, handoff notes | Setup |
| S5 | Sun 13, 21:43 to 22:02 | 24 m | Pass marks confirmed (#147); crew stage models (#148) | Admin 5 m, harness dev 19 m |
| S6 | Sun 13, 22:54 to 22:57 | 8 m | First crew run `brief-bt_vc6a1` stops after the brief | Friction (Define) |
| S7 | Mon 14, 13:07 to 13:30 | 29 m | OpenAI key not working; no Anthropic key | Friction (Define) |
| S8 | Mon 14, 15:01 to 16:20 | 84 m | Key cut off when pasted, crew switched to one provider (#149) to 15:20. Then the crew run `brief-n_35k0p_`: discovery, requirements, architecture, UX, stories, with questions about what review changes | Friction 20 m, product owner (Define review) 55 m, with some confusion about crew's review flow |
| S9 | Tue 15, 13:49 to 14:08 | 23 m | Backlog approved; session files stories #5 to #9; PR #10 | Product owner |
| S10 | Tue 15, 15:24 to 15:46 | 27 m | Start #5; `eh` docs path error; PR #12; #150 filed | Friction (#5) |
| S11 | Tue 15, 19:03 to 19:25 | 27 m | Merge #12, rerun the #5 review, update the branch, test and merge #11 | Friction 15 m, product owner 10 m |
| S12 | Tue 15, 20:15 to 20:44 | 34 m | `eh take 150` (craftiq); #6 fails on ESLint, PR #13; #151 to #153 and eh-v0.2.1; resume #6 | Friction (#6) 15 m, harness dev 20 m |
| S13 | Wed 16, 11:27 to 12:13 | 51 m | #6: merge main into the branch, resume, notes; auto-mode idea for `eh` | Friction (#6) 45 m, harness dev 5 m |
| (gap) | Wed 16, about 13:32 | about 5 m (guess) | Owner pastes the session's `codex exec` command for #6's CI failure; Codex runs about 2 minutes | Friction (#6), the help event |
| S14 | Wed 16, 13:34 to 13:36 | 7 m | CI fix note posted on #14 | Friction (#6) |
| S15 | Wed 16, 16:27 to 18:03 | 100 m | #154 filed; test and merge #14; question on BT-03's copy; #7 started twice from the wrong directory, then the right one; eh milestone work (#154/#155, #121/#156 and its review fixes) | Product owner 15 m, friction 12 m, harness dev 73 m |
| S16 | Wed 16, 21:59 | 5 m | Question about `eh fix` | Harness dev |
| S17 | Wed 16, 22:50 to Thu 00:00 | 74 m | #156 to #158 and eh-v0.2.2 to 23:08. Then: test and merge #15, run #8, test and merge #16, run #9, ask about BT-06's owner steps | Harness dev 18 m, product owner 46 m |
| S18 | Fri 18, 00:22 to 00:24 | 7 m | Test and merge #17 | Product owner |
| S19 | Sun 20, 15:02 to 15:12 | 15 m | Cost question; usage PR #18 | Admin |
| S20 | Sun 20, 16:27 to 16:39 | 17 m | Preview can't load or add books; Neon branch limit; branches deleted in the Neon console | Friction (Neon), plus console time not recorded: about 15 m (guess) |
| S21 | Sun 20, 23:16 to 23:32 | 21 m | Retest preview and production; merge #18; report question | Friction (Neon retest) 10 m, admin 10 m |
| S22 | Mon 21, 12:32 to 12:46 | 20 m | This reconstruction | Admin |

## Known gaps

- Lengths are lower bounds, and the splits marked "guess" (mainly S2 and S8) are estimates.
- Sunday the 13th, 14:05 to 16:43, has no record; the owner says it was unrelated work.
- BT-04 and BT-06 owner steps are not done yet. Their time belongs to product owner work when
  they are.
- The Claude pass logs time as it goes, in `docs/h1-time-log.md`.

## Findings for the H1 report

- **Human gates and attention set the elapsed time.** 57 hours of elapsed time for 25.7 agent
  minutes. With the owner present, a story went from start to merge in 18 minutes (#8). Without,
  a gate waited until the owner remembered to come back. Agent work is short enough that the
  owner switches to something else and forgets the gate. Candidate remedies, for the stage 2 and 3
  plans rather than now:
  - a notification when a gate opens (PR ready, review posted, CI failed);
  - batching the gates, so one sitting tests and merges several stories;
  - running the next independent story while a gate waits;
  - the unattended `eh` work already planned (#82 to #85, #93).
- **Harness friction cost more owner time than product work** in this pass (3.8 h against
  2.6 h). Most of it is one-time: fixed in eh-v0.2.1 and v0.2.2, or set up once.
- **Owner time is hard to reconstruct afterwards.** The Claude pass should log time as it goes.
