import { randomUUID } from "node:crypto";
import { devices, expect, test, type Locator, type Page } from "@playwright/test";

const phoneViewport = { width: 375, height: 812 };
const entryNumber = /^Entry \d+$/;

function titleField(page: Page) {
  return page.getByRole("textbox", { name: "Book title", exact: true });
}

function addButton(page: Page) {
  return page.getByRole("button", { name: "Add book", exact: true });
}

function entriesWithTitle(page: Page, title: string) {
  return page.getByRole("listitem").filter({ has: page.getByText(title, { exact: true }) });
}

function markButton(entry: Locator) {
  return entry.getByRole("button", { name: /^Mark as read \(entry \d+\)$/ });
}

function status(entry: Locator, name: "Unread" | "Read") {
  return entry.getByText(name, { exact: true });
}

async function tabTo(page: Page, target: Locator) {
  // Other tests can add unread rows to the shared database. Traverse the actual tab order.
  const controls = await page.locator('main :is(a[href], button:enabled, input:not([type="hidden"]))').count();
  for (let tabs = 0; tabs <= controls; tabs++) {
    await page.keyboard.press("Tab");
    if (await target.and(page.locator(":focus")).count()) break;
  }
  await expect(target).toBeFocused();
}

async function expectFocusOutline(control: Locator) {
  await expect(control).toBeFocused();
  await expect(control).toHaveCSS("outline-style", "solid");
  await expect(control).toHaveCSS("outline-width", "2px");
  await expect(control).toHaveCSS("outline-offset", "2px");
  await expect.poll(() => control.evaluate((element) => {
    const body = getComputedStyle(document.body);
    const outline = getComputedStyle(element).outlineColor;
    return outline === body.color && outline !== body.backgroundColor;
  })).toBe(true);
}

async function expectPhoneWidth(page: Page) {
  expect(await page.evaluate(() => window.innerWidth)).toBe(phoneViewport.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(phoneViewport.width);
}

test.describe("desktop handoff", () => {
  test.skip(({ isMobile }) => isMobile, "Uses desktop browser controls");

  test("adds and marks a book with pointer clicks", async ({ page }) => {
    const title = `The Clockwork Orchard ${randomUUID()}`;
    await page.goto("/");
    await titleField(page).click();
    // Supply text after the click, as an on-screen keyboard would.
    await page.keyboard.insertText(title);
    await addButton(page).click();

    const entry = entriesWithTitle(page, title);
    await expect(entry.getByText(title, { exact: true })).toBeVisible();
    await expect(status(entry, "Unread")).toBeVisible();
    await markButton(entry).click();
    await expect(status(entry, "Read")).toBeVisible();
    await expect(markButton(entry)).toHaveCount(0);
  });

  test("adds and marks a book using only the keyboard with visible focus", async ({ page }) => {
    const title = `A Lantern for Winter ${randomUUID()}`;
    await page.goto("/");
    const field = titleField(page);
    const add = addButton(page);
    await expect(field).toBeVisible();
    await expect(page.getByText("Loading books…", { exact: true })).toHaveCount(0);

    await tabTo(page, field);
    await expectFocusOutline(field);
    await page.keyboard.press("Tab");
    await expectFocusOutline(add);
    await page.keyboard.press("Shift+Tab");
    await expectFocusOutline(field);
    await page.keyboard.type(title);
    await page.keyboard.press("Enter");

    const entry = entriesWithTitle(page, title);
    await expect(entry.getByText(title, { exact: true })).toBeVisible();
    await expect(status(entry, "Unread")).toBeVisible();
    const mark = markButton(entry);
    await tabTo(page, mark);
    await expectFocusOutline(mark);
    await page.keyboard.press("Space");

    await expectFocusOutline(status(entry, "Read"));
    await expect(mark).toHaveCount(0);
  });

  test("only the selected entry number changes across phone and desktop contexts", async ({ page: desktop, browser, baseURL }) => {
    const title = `The Moonlit Aviary ${randomUUID()}`;
    const phoneContext = await browser.newContext({ ...devices["Pixel 7"], viewport: phoneViewport, baseURL });
    try {
      const phone = await phoneContext.newPage();
      await desktop.goto("/");
      await phone.goto("/");
      const phoneEntries = entriesWithTitle(phone, title);
      for (const count of [1, 2]) {
        await titleField(phone).tap();
        await phone.keyboard.insertText(title);
        await addButton(phone).tap();
        await expect(phoneEntries).toHaveCount(count);
        await expect(titleField(phone)).toHaveValue("");
        await expect(addButton(phone)).toBeEnabled();
      }

      const [otherNumber, chosenNumber] = await phoneEntries.getByText(entryNumber).allTextContents();
      expect(otherNumber).toMatch(entryNumber);
      expect(chosenNumber).toMatch(entryNumber);
      expect(chosenNumber).not.toBe(otherNumber);

      const copy = (page: Page, number: string) =>
        entriesWithTitle(page, title).filter({ has: page.getByText(number, { exact: true }) });

      await desktop.reload();
      for (const page of [phone, desktop]) {
        await expect(status(copy(page, otherNumber), "Unread")).toBeVisible();
        await expect(status(copy(page, chosenNumber), "Unread")).toBeVisible();
      }
      await copy(desktop, chosenNumber)
        .getByRole("button", { name: `Mark as read (${chosenNumber.toLowerCase()})`, exact: true })
        .click();
      await expect(status(copy(desktop, chosenNumber), "Read")).toBeVisible();

      await phone.reload();
      for (const page of [desktop, phone]) {
        await expect(status(copy(page, chosenNumber), "Read")).toBeVisible();
        await expect(markButton(copy(page, chosenNumber))).toHaveCount(0);
        await expect(status(copy(page, otherNumber), "Unread")).toBeVisible();
        await expect(markButton(copy(page, otherNumber))).toBeEnabled();
      }
    } finally {
      await phoneContext.close();
    }
  });
});

test.describe("phone handoff", () => {
  test.skip(({ isMobile }) => !isMobile, "Uses a touch-enabled phone viewport");
  test.use({ viewport: phoneViewport });

  test("adds and marks a 200-character title with taps and no horizontal scrolling", async ({ page }) => {
    const title = `TheThousandGlassIslands-${randomUUID()}`.padEnd(200, "x");
    await page.goto("/");
    await titleField(page).tap();
    await page.keyboard.insertText(title);
    await expectPhoneWidth(page);
    await addButton(page).tap();

    const entry = entriesWithTitle(page, title);
    const savedTitle = entry.getByText(title, { exact: true });
    await expect(savedTitle).toBeVisible();
    await expect(status(entry, "Unread")).toBeVisible();
    const mark = markButton(entry);
    await expect(mark).toBeVisible();
    const titleLines = await savedTitle.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size;
    });
    expect(titleLines).toBeGreaterThan(1);
    await expectPhoneWidth(page);

    await mark.tap();
    await expect(status(entry, "Read")).toBeVisible();
    await expect(mark).toHaveCount(0);
    await expectPhoneWidth(page);
  });
});
