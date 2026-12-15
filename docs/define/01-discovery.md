# Personal book tracker — H1 investment draft

**Recommendation: Validate with a small pilot before investing in the full app.** You tried to check or update your list on another device, and the book wasn’t there. That gives the pilot a concrete task to test. It doesn’t tell us how often you switch devices, what you did when the book was missing, or how much that interruption costs you.

### Why it may be worth building

With a browser-local list, you can go back to the original browser or enter the book again. The first workaround means putting off the task until that browser is available; the second leaves you with two lists to keep in step. Doing nothing keeps that trade-off. If switching devices is rare and waiting is fine, a database-backed app may not be worth maintaining.

### Smallest useful experiment

Keep the approved stack: **Next.js on Vercel, with books in Postgres**. Build only enough of the no-sign-in pilot to add a book, see it from another browser, and mark that entry as read. Give each entry its own ID and update by ID, not title. The earlier duplicate-title behavior is a reported bug; its cause hasn’t been confirmed.

**Primary outcome metric:** the share of cross-device attempts in which you find the book without re-entering it, mark only the intended entry as read, and see the correct status back on the first device after refresh.

Run one attempt on a real reading-list task. For a second, add two entries with the same title and mark just one as read. Use a phone and a desktop browser, and complete the desktop steps by keyboard. Record the expected and actual status of each entry.

**Decision threshold:** Aim for **2 of 2 successful attempts**. Proceed only if both pass and the real task avoided a workaround that matters to you. If either fails, fix and retest the pilot rather than expanding it. If the handoff works but adds little value, park the full app.

**Unresolved release choice:** With one shared list and no sign-in, anyone who can reach an unrestricted deployment could read or change it. Use test titles until you decide whether that access is acceptable or the deployment needs restricted access.

### Your next action

- **Pending decision:** Approve or park the limited pilot, not the full build.
- **Untested assumption:** Cross-device access solves a recurring inconvenience worth maintaining an app for.
- **First observable action:** At your next device switch, note what you wanted to do and what you had to do instead.
- **Evidence to bring back:** That workaround and its cost in delay or repeat entry; if the pilot is approved, the expected and actual book states from both attempts.
