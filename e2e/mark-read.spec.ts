import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("marks only the chosen same-title entry and keeps that result after reloading", async ({ page, isMobile }) => {
  const title = `Tehanu ${randomUUID()}`;
  await page.goto("/");
  const titleField = page.getByRole("textbox", { name: "Book title" });
  const copies = page.getByRole("listitem").filter({ has: page.getByText(title, { exact: true }) });

  for (const count of [1, 2]) {
    await titleField.fill(title);
    await page.getByRole("button", { name: "Add book" }).click();
    await expect(copies).toHaveCount(count);
  }

  const entryNumber = /^Entry \d+$/;
  const otherNumber = await copies.nth(0).getByText(entryNumber).innerText();
  const chosenNumber = await copies.nth(1).getByText(entryNumber).innerText();
  expect(chosenNumber).not.toBe(otherNumber);
  const otherCopy = copies.filter({ has: page.getByText(otherNumber, { exact: true }) });
  const chosenCopy = copies.filter({ has: page.getByText(chosenNumber, { exact: true }) });
  const otherButton = otherCopy.getByRole("button", { name: `Mark as read (${otherNumber.toLowerCase()})` });
  const chosenButton = chosenCopy.getByRole("button", { name: `Mark as read (${chosenNumber.toLowerCase()})` });
  await expect(otherCopy.getByText("Unread", { exact: true })).toBeVisible();
  await expect(chosenCopy.getByText("Unread", { exact: true })).toBeVisible();
  await expect(otherButton).toBeVisible();

  if (isMobile) {
    await chosenButton.tap();
  } else {
    await chosenButton.press("Enter");
  }

  const read = chosenCopy.getByText("Read", { exact: true });
  await expect(read).toBeFocused();
  await expect(chosenButton).toHaveCount(0);
  await expect(otherCopy.getByText("Unread", { exact: true })).toBeVisible();
  await expect(otherButton).toBeVisible();

  await page.reload();
  await expect(read).toBeVisible();
  await expect(chosenButton).toHaveCount(0);
  await expect(otherCopy.getByText("Unread", { exact: true })).toBeVisible();
  await expect(otherButton).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );
});
