# Personal book tracker — implementation design for review

**Approved constraints:** Next.js on Vercel, Postgres as the source of truth, one shared list, and no app sign-in.

**Proposed design:** Use one server-rendered page with native HTML forms and two Next.js Server Actions. The browser submits a title to add a book and an entry ID to mark a book as read. It never connects to Postgres. Fetch the list afresh on every page request so a refresh on either device shows committed changes.

```mermaid
flowchart LR
    phone["Phone browser"]
    desktop["Desktop browser"]
    subgraph vercel["Vercel deployment · one Next.js app"]
        page["List page and forms"]
        actions["Server Actions: add / mark read"]
        store["Server-only book queries"]
        logs["Runtime logs"]
    end
    subgraph external["External dependency · managed Postgres"]
        db[("books table")]
    end
    phone <-->|"HTTPS: load page / submit form"| page
    desktop <-->|"HTTPS: load page / submit form"| page
    page -->|"Read current list"| store
    page -->|"Form submission: title or ID"| actions
    actions -->|"Validated insert or update"| store
    store <-->|"Pooled TLS connection: SQL / result"| db
    actions -->|"Committed: reload list; failed: show error"| page
    store -->|"Query failures and timing, without titles"| logs
```

| Component | Responsibility and interface | Data ownership |
|---|---|---|
| List page and forms | Render `GET /` with a labeled title field, an Add button, and a Mark as read button on each unread row. Show read status as text. | Holds form input and rendered rows, not a saved browser list. |
| Server Actions | `addBook(title)` trims input and rejects a blank title. `markRead(id)` validates the ID and sets read status to true; it never toggles. | Own validation and mutation outcomes; no user or session records. |
| Server-only queries | List rows in stable ID order, insert one row, or update one primary key using parameterized SQL. Return the affected ID to the action. | Sole application interface to the book records and database credentials. |
| Managed Postgres | Store `books(id bigint generated always as identity primary key, title text not null, is_read boolean not null default false)`. Allow repeated titles. | Authoritative copy of each entry and its status. |

### Request and failure paths

After you add two copies of the same title on your phone, refreshing the desktop page reads two rows from Postgres. Show each entry number beside its title and include it in the button’s accessible name, so you can distinguish the copies before acting. Selecting entry 42 submits `42`, not the title. The action runs `UPDATE books SET is_read = true WHERE id = $1 RETURNING id`. On commit, reload the list; a phone refresh then shows entry 42 as read and the other copy unchanged. Repeating the read action is harmless. This guards against the reported behavior without assuming its cause.

If the update returns no row, show “Entry not found; refresh the list.” If the database connection drops before confirmation, show “Couldn’t confirm the change. Refresh to check.” Don’t display success or automatically repeat an add: the insert may already have committed. A failed list query shows a load error and a retry control, not an empty list.

### Hosting, access, and operations

- **Hosting and storage:** Run the page and actions in one Vercel region near managed Postgres. Use the provider’s pooled connection endpoint for short-lived requests. Keep credentials in server-only environment variables. Disable page and list caching; a database read per refresh is a reasonable cost for one reader and avoids stale status. Other devices need a refresh, not a live connection.
- **Identity and release access:** An entry ID selects a book; it does not authorize access. On an unrestricted deployment, anyone who can reach the app can read or change the list. The open choice is whether to accept that or require a deployment-level access gate, which would add an access step on each device without adding app accounts. Use test titles until that decision is made.
- **Deployment:** Keep the schema migration in version control. Give preview deployments a separate test database and credentials. Check the migration and duplicate-title regression there, then apply the migration to production before promoting the matching app build. Enable managed backups and verify a restore into a separate database before relying on personal records.
- **Monitoring:** Log operation name, request ID, duration, and outcome in Vercel; omit titles, form bodies, and connection strings. Alert on repeated database failures. Logs can explain a failed request, but they cannot tell whether switching devices saved you repeat entry.

### Release checks and handoff

Before release, the implementer should exercise add, view, and mark-read by mouse alone, then by keyboard alone with visible focus, and by touch on a phone without horizontal scrolling. Use wrapping rows and native controls; after a read button disappears, move focus to that row’s updated status rather than losing the keyboard position. For the duplicate-title regression, record both IDs and their statuses before the action and after refresh. Pass only if the selected ID alone changes.

After release, record expected and actual states for your first two cross-device attempts: one real reading-list task and one duplicate-title check. Note any delay or repeat entry. **Two successful attempts is the proposed initial check, not a measured result or reliability estimate.**
