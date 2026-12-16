import { expect, vi } from "vitest";

export const driverError = new Error("The Other Wind at postgres://reader:secret@host/books");

export function captureLog() {
  const output = vi.spyOn(console, "log").mockImplementation(() => {});
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});

  return (operation: string, outcome: string, requestId: unknown = "test-request") => {
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
    expect(output).toHaveBeenCalledExactlyOnceWith(expect.any(String));
    const line = output.mock.calls[0][0];
    expect(line).not.toMatch(/[\r\n]/);
    const event = JSON.parse(line);
    expect(event).toStrictEqual({ operation, requestId, durationMs: expect.any(Number), outcome });
    expect(event.durationMs).toBeGreaterThanOrEqual(0);
  };
}
