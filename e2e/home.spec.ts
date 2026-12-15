import { expect, test } from "@playwright/test";

test("home page shows the app name and the empty reading list", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Book tracker" })).toBeVisible();
  await expect(page.getByText("No books yet", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add your first book" })).toHaveAttribute("href", "#add-book");
});

test("health check reaches the database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ status: "ok" });
});
