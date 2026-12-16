import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("logs a shared list load, add and mark-read without the title", async ({ page }) => {
  const title = `The Silver Observatory ${randomUUID()}`;
  const requestId = randomUUID();
  await page.setExtraHTTPHeaders({ "x-request-id": requestId });
  await page.goto("/");
  await expect(page.getByText("Loading books…")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Book title" }).fill(title);
  await page.getByRole("button", { name: "Add book" }).click();
  const entry = page.getByRole("listitem").filter({ hasText: title });
  await entry.getByRole("button", { name: /Mark as read/ }).click();
  await expect(entry.getByText("Read", { exact: true })).toBeVisible();

  const output = readFileSync(".next/playwright-server.log", "utf8");
  expect(output).not.toContain(title);
  const events = output.split("\n").filter(line => line.includes(requestId)).map(line => JSON.parse(line));
  // The add also refreshes the list, which can produce another load.
  for (const operation of ["loadList", "addBook", "markRead"]) {
    expect(events).toContainEqual({ operation, requestId, outcome: "ok", durationMs: expect.any(Number) });
  }
});
