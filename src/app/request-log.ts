import { randomUUID } from "node:crypto";
import { headers } from "next/headers";

type Operation = "loadList" | "addBook" | "markRead";
type Outcome = "ok" | "invalid" | "not_found" | "db_error";

export async function startRequestLog(operation: Operation) {
  const start = performance.now();
  const requestId = (await headers()).get("x-request-id") ?? randomUUID();

  // Keep request data and driver errors out of the log, even on failure.
  return (outcome: Outcome) => {
    const durationMs = Math.round(performance.now() - start);
    console.log(JSON.stringify({ operation, requestId, durationMs, outcome }));
  };
}
