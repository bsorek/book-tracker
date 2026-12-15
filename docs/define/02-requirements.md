# Personal book tracker — H1 MVP release draft

**Outcome:** You keep one reading list across devices and browsers. You can add a book on your phone, find it on your desktop without entering it again, and mark that entry as read without changing another copy.

**Release scope:** Ship the full one-reader app: add a book, view the list and its read statuses, and mark an entry as read. **Every action works with both mouse and keyboard.** The app also supports touch on mobile. Use the approved stack: Next.js on Vercel, with books and read statuses stored in Postgres. There is no app sign-in.

### Acceptance criteria

| Check | Pass condition |
|---|---|
| Mouse and keyboard | Complete all three actions using only a mouse, then repeat using only a keyboard. Keyboard focus is visible throughout. “Keyboard only” describes the test, not a restriction on how you use the app. |
| Mobile | On a phone, add a book, view the list, and mark an entry as read using touch, without horizontal scrolling. |
| Persistence | Add a book on the phone. After refresh, it appears as unread in a desktop browser without repeat entry. Mark it as read there; after refresh, the phone shows it as read. |
| Duplicate-title regression | Add two unread entries with the same title. Each has a stable ID, and the read action updates by ID. Mark one entry, refresh, and verify by ID that only the selected entry is read. This checks the earlier prototype report without assuming its cause. |

Editing, deletion, and richer book details are deferred: none is needed to maintain the add-and-mark-read workflow in the brief. Separate accounts are outside the one-reader scope.

### Success after release

- **Audience and metric:** For you, the sole reader, measure the share of cross-device attempts in which you find the book without re-entering it, mark only the intended entry as read, and see the correct status back on the first device after refresh.
- **Baseline:** Unknown. You reported a missing book after switching devices, but there is no measured failure rate.
- **Proposed target and window:** Both of the first two cross-device attempts after release succeed: one real reading-list task and one duplicate-title check. Two attempts are an initial check, not a reliability estimate.
- **Measurement and decision:** Record the expected and actual entry states for each attempt and any delay or repeat entry. If either fails, prioritize a fix and repeat the check before adding features. If both pass, use whether the real handoff avoided a meaningful workaround to decide whether further investment is warranted.

**Open release decision — deployment access:** With one list and no app sign-in, anyone who can reach an unrestricted deployment can read or change it. Before using personal titles, decide whether that access is acceptable or access must be restricted at deployment. Until then, use test titles.
