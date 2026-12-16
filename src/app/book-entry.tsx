"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { markRead } from "./mark-read";

const errors = {
  "not-found": "That book couldn't be found. Refresh the list before choosing a copy.",
  unconfirmed: "Couldn't confirm the change. Refresh to check before trying again.",
};

export function BookEntry({ id, title, isRead }: { id: string; title: string; isRead: boolean }) {
  const [state, formAction, pending] = useActionState(markRead, "idle");
  const readStatus = useRef<HTMLSpanElement>(null);
  const confirmed = state === "read";
  const error = !pending && (state === "not-found" || state === "unconfirmed") ? errors[state] : null;

  useEffect(() => {
    if (confirmed) readStatus.current?.focus();
  }, [confirmed]);

  return (
    <li className="px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <span className="block text-sm text-muted-foreground">Entry {id}</span>
          <span>{title}</span>
        </div>
        {isRead || confirmed ? (
          <span
            ref={readStatus}
            tabIndex={-1}
            className="shrink-0 rounded-sm text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Read
          </span>
        ) : (
          <form action={formAction} className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-sm text-muted-foreground">Unread</span>
            <input type="hidden" name="id" value={id} />
            <Button
              type="submit"
              variant="outline"
              aria-label={`Mark as read (entry ${id})`}
              disabled={pending}
              className="min-h-11"
            >
              Mark as read
            </Button>
          </form>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </li>
  );
}
