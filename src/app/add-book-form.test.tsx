// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AddBookForm } from "./add-book-form";
import { addBook, type AddBookState } from "./add-book";

vi.mock("./add-book", () => ({ addBook: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it("submits a labeled title and links the server's validation error to the field", async () => {
  vi.mocked(addBook).mockResolvedValueOnce("invalid-title");
  const user = userEvent.setup();
  render(<AddBookForm />);

  const section = screen.getByRole("region", { name: "Add a book" });
  const title = within(section).getByRole("textbox", { name: "Book title" });
  const submit = within(section).getByRole<HTMLButtonElement>("button", { name: "Add book" });
  expect(section.id).toBe("add-book");
  expect(within(section).getAllByRole("button")).toEqual([submit]);
  expect(within(section).getAllByRole("textbox")).toEqual([title]);
  expect(submit.form).toBe(title.closest("form"));

  await user.click(submit);

  const error = await screen.findByRole("alert");
  expect(error.textContent).toBe("Enter a book title. Spaces alone don't count.");
  expect(title.getAttribute("aria-describedby")).toBe(error.id);
  expect(title.getAttribute("aria-invalid")).toBe("true");
  expect(screen.queryByText("Book added.")).toBeNull();
});

it("disables submission while saving and announces success only after confirmation", async () => {
  const result = Promise.withResolvers<AddBookState>();
  vi.mocked(addBook).mockReturnValueOnce(result.promise);
  const user = userEvent.setup();
  render(<AddBookForm />);

  await user.type(screen.getByRole("textbox", { name: "Book title" }), "  The Other Wind  ");
  const submit = screen.getByRole<HTMLButtonElement>("button", { name: "Add book" });
  await user.click(submit);

  expect(submit.disabled).toBe(true);
  expect(screen.getByRole("status").textContent).toBe("");
  expect(vi.mocked(addBook).mock.calls[0][1].get("title")).toBe("  The Other Wind  ");

  await act(async () => result.resolve("added"));

  expect(screen.getByRole("status").textContent).toBe("Book added.");
  expect(submit.disabled).toBe(false);
});

it("replaces a previous success with refresh guidance after an unconfirmed submission", async () => {
  const action = vi.mocked(addBook).mockResolvedValueOnce("added").mockResolvedValueOnce("unconfirmed");
  const user = userEvent.setup();
  render(<AddBookForm />);

  const title = screen.getByRole("textbox", { name: "Book title" });
  const submit = screen.getByRole("button", { name: "Add book" });
  await user.type(title, "The Other Wind");
  await user.click(submit);
  expect(await screen.findByText("Book added.")).toBeTruthy();

  await user.type(title, "Tehanu");
  await user.click(submit);

  const error = await screen.findByRole("alert");
  expect(error.textContent).toBe("Couldn't confirm the change. Refresh to check before trying again.");
  expect(screen.queryByText("Book added.")).toBeNull();
  expect(action).toHaveBeenCalledTimes(2);
});
