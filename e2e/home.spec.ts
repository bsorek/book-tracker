import { expect, test } from "@playwright/test";

test("home page shows the app name and the add book form", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Book tracker" })).toBeVisible();
  const addBook = page.getByRole("region", { name: "Add a book" });
  await expect(addBook).toHaveAttribute("id", "add-book");
  await expect(addBook.getByRole("textbox", { name: "Book title" })).toBeVisible();
  await expect(addBook.getByRole("button", { name: "Add book" })).toBeVisible();
});

test("health check reaches the database", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ status: "ok" });
});
