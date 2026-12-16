import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("blank and spaces-only submissions show an accessible title error", async ({ page }) => {
  await page.goto("/");
  const formSection = page.getByRole("region", { name: "Add a book" });
  const title = formSection.getByRole("textbox", { name: "Book title" });
  const submit = formSection.getByRole("button", { name: "Add book" });

  for (const value of ["", "   "]) {
    await title.fill(value);
    await submit.click();

    await expect(title).toHaveAttribute("aria-invalid", "true");
    await expect(title).toHaveAccessibleDescription("Enter a book title. Spaces alone don't count.");
    await expect(formSection.getByRole("alert")).toBeVisible();
    await expect(formSection.getByRole("status")).toBeEmpty();
  }
});

test("one submission saves an unread book that appears in a second context", async ({ page, browser, baseURL }) => {
  const title = `The Other Wind ${randomUUID()}`;
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Book title" });
  await field.fill(`  ${title}  `);
  await field.press("Enter");

  const formSection = page.getByRole("region", { name: "Add a book" });
  await expect(formSection.getByRole("status")).toHaveText("Book added.");
  const savedBook = page.getByRole("listitem").filter({ has: page.getByText(title, { exact: true }) });
  await expect(savedBook).toHaveCount(1);
  await expect(savedBook.getByText("Unread", { exact: true })).toBeVisible();

  const secondContext = await browser.newContext({ baseURL });
  try {
    const secondPage = await secondContext.newPage();
    await secondPage.goto("/");
    const sharedBook = secondPage.getByRole("listitem").filter({ has: secondPage.getByText(title, { exact: true }) });
    await expect(sharedBook).toHaveCount(1);
    await expect(sharedBook.getByText("Unread", { exact: true })).toBeVisible();
  } finally {
    await secondContext.close();
  }
});
