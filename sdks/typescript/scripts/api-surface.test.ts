import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  buildSurface,
  collectEntryPoints,
  DECLARATION_NOT_FOUND,
  type EntrySurface,
  GOLDEN_PATH,
  normalizeEol,
  renderSurface,
} from "./api-surface.js";
import { packageRoot, readFromPackage, readFromRepo } from "./paths.ts";

describe("renderSurface", () => {
  const surfaces: EntrySurface[] = [
    {
      label: ".",
      exports: [
        {
          name: "Item",
          typeOnly: true,
          source: "./types.js",
          declaration: "export interface Item {\n    id: string;\n}",
          deprecated: null,
          stability: "stable",
        },
        {
          name: "VERSION",
          typeOnly: false,
          source: "./types.js",
          declaration: 'export declare const VERSION = "1";',
          deprecated: null,
          stability: "stable",
        },
      ],
    },
  ];

  test("marks the file as generated and names the regeneration command", () => {
    const out = renderSurface(surfaces);
    expect(out).toContain("GENERATED FILE");
    expect(out).toContain("bun run api:surface");
  });

  test("renders one section per entry point with its export count", () => {
    const out = renderSurface(surfaces);
    expect(out).toContain("## `.`");
    expect(out).toContain("2 exports.");
  });

  test("flags type-only exports and fences each declaration", () => {
    const out = renderSurface(surfaces);
    expect(out).toContain("### `Item` *(type-only)*");
    expect(out).toContain("### `VERSION`");
    expect(out).not.toContain("### `VERSION` *(type-only)*");
    expect(out).toContain("```ts\nexport interface Item {\n    id: string;\n}\n```");
  });

  test("ends with exactly one trailing newline and contains no CR", () => {
    const out = renderSurface(surfaces);
    expect(out.endsWith("\n")).toBe(true);
    expect(out.endsWith("\n\n")).toBe(false);
    expect(out).not.toContain("\r");
  });

  test("is stable across repeated calls", () => {
    expect(renderSurface(surfaces)).toBe(renderSurface(surfaces));
  });
});

describe("the committed API surface", () => {
  // Same root anchoring as the CLI, so `bun test` works from any cwd.
  const pkgText = readFromPackage("package.json");

  test("dist/ has been built", () => {
    expect(
      existsSync(join(packageRoot, "dist/index.d.ts")),
      "dist/ is missing — run `bun run build` before `bun test`",
    ).toBe(true);
  });

  test("no entry point is empty — an empty surface would pass vacuously forever", () => {
    for (const surface of buildSurface(collectEntryPoints(pkgText), readFromPackage)) {
      expect(
        surface.exports.length,
        `exports["${surface.label}"] extracted zero exports — the extractor is broken`,
      ).toBeGreaterThan(0);
    }
  });

  test("matches docs/api-surface.md", () => {
    const actual = renderSurface(buildSurface(collectEntryPoints(pkgText), readFromPackage));
    const committed = normalizeEol(readFromRepo(GOLDEN_PATH));

    if (actual !== committed) {
      const actualLines = actual.split("\n");
      const committedLines = committed.split("\n");
      const at = actualLines.findIndex((line, i) => line !== committedLines[i]);
      throw new Error(
        `The public API surface changed but ${GOLDEN_PATH} was not regenerated.\n\n` +
          `First difference at line ${at + 1}:\n` +
          `  committed: ${committedLines[at] ?? "(end of file)"}\n` +
          `  actual:    ${actualLines[at] ?? "(end of file)"}\n\n` +
          "If this change is intentional, re-baseline it and make sure the commit carries\n" +
          "the matching semver bump:\n\n    bun run build && bun run api:surface\n",
      );
    }
    expect(actual).toBe(committed);
  });

  test("covers every exports entry point", () => {
    const committed = readFromRepo(GOLDEN_PATH);
    for (const entry of collectEntryPoints(pkgText)) {
      expect(committed, `${GOLDEN_PATH} has no section for exports["${entry.label}"]`).toContain(
        `## \`${entry.label}\``,
      );
    }
  });

  test("never bakes an unresolved-declaration placeholder into the committed baseline", () => {
    // A `(declaration not found)` sentinel here would mean some export's signature is
    // silently unguarded — see DECLARATION_NOT_FOUND and the CLI's pre-write refusal.
    const committed = readFromRepo(GOLDEN_PATH);
    expect(committed).not.toContain(DECLARATION_NOT_FOUND);
  });
});
