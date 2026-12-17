import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const modules = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter(file => /\.[cm]?[jt]sx?$/.test(file) && !file.includes(".test."))
  .map(file => path.join("src", file));

it("keeps DATABASE_URL in the server-only database module and out of public configuration", () => {
  for (const file of [...modules, "next.config.ts"]) {
    const source = readFileSync(file, "utf8");
    expect(source, file).not.toMatch(/NEXT_PUBLIC_\w*DATABASE_URL/);
    if (file === "src/db/index.ts") {
      expect(source).not.toContain("NEXT_PUBLIC_");
      expect(source).toMatch(/^import ["']server-only["']/m);
    } else {
      expect(source, file).not.toContain("DATABASE_URL");
    }
  }
});

it("keeps database imports out of Client Components", () => {
  for (const file of modules) {
    const source = readFileSync(file, "utf8");
    if (!/^\s*["']use client["']/m.test(source)) continue;

    for (const { fileName } of ts.preProcessFile(source).importedFiles) {
      const target = fileName.startsWith("@/")
        ? path.resolve("src", fileName.slice(2))
        : path.resolve(path.dirname(file), fileName);
      expect(path.relative("src", target), file).not.toMatch(/^db(?:\/|$)/);
    }
  }
});
