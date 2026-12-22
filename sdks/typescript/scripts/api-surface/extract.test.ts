/** Entry points, specifiers, and the surface built from them. */

import { describe, expect, test } from "bun:test";
import {
  buildSurface,
  collectEntryPoints,
  DECLARATION_NOT_FOUND,
  resolveSpecifier,
} from "../api-surface.js";

describe("collectEntryPoints", () => {
  test("derives one entry per exports key, from the types condition, sorted by label", () => {
    const pkg = JSON.stringify({
      exports: {
        "./testing": { bun: "./src/testing/index.ts", types: "./dist/testing/index.d.ts" },
        ".": { bun: "./src/index.ts", types: "./dist/index.d.ts" },
      },
    });
    expect(collectEntryPoints(pkg)).toEqual([
      { label: ".", file: "dist/index.d.ts" },
      { label: "./testing", file: "dist/testing/index.d.ts" },
    ]);
  });

  test("throws when an entry has no types condition, rather than skipping it", () => {
    const pkg = JSON.stringify({ exports: { "./x": { import: "./dist/x.js" } } });
    expect(() => collectEntryPoints(pkg)).toThrow(/no "types" condition/);
  });

  test("throws when there is no exports map at all", () => {
    expect(() => collectEntryPoints("{}")).toThrow(/no exports map/);
  });

  test("throws on a string-valued exports entry rather than silently skipping it", () => {
    const pkg = JSON.stringify({
      exports: { ".": { types: "./dist/index.d.ts" }, "./package.json": "./package.json" },
    });
    expect(() => collectEntryPoints(pkg)).toThrow(/exports\["\.\/package\.json"\]/);
  });

  test("throws on a nested conditional entry rather than misreporting it as having no types condition", () => {
    // The guard only understands a flat `types` condition; a `types` nested under
    // `import`/`require` is refused loudly rather than resolved incorrectly or dropped.
    const pkg = JSON.stringify({
      exports: {
        "./x": {
          import: { types: "./dist/x.d.ts", default: "./dist/x.js" },
          require: { types: "./dist/x.d.cts", default: "./dist/x.cjs" },
        },
      },
    });
    expect(() => collectEntryPoints(pkg)).toThrow(/no "types" condition/);
  });

  test("sorts entry labels ordinally, not through locale-aware collation", () => {
    // Under default-locale localeCompare, "./apple" sorts before "./Zebra" (case folded);
    // ordinally, uppercase-initial "./Zebra" sorts first. This pins the ordinal behavior.
    const pkg = JSON.stringify({
      exports: {
        "./apple": { types: "./dist/apple.d.ts" },
        "./Zebra": { types: "./dist/zebra.d.ts" },
      },
    });
    expect(collectEntryPoints(pkg).map((e) => e.label)).toEqual(["./Zebra", "./apple"]);
  });
});

describe("resolveSpecifier", () => {
  test("resolves a .js specifier to the sibling .d.ts, with forward slashes", () => {
    expect(resolveSpecifier("dist/ipc/index.d.ts", "./ndjson-line-reader.js")).toBe(
      "dist/ipc/ndjson-line-reader.d.ts",
    );
  });

  test("resolves a parent-relative specifier", () => {
    expect(resolveSpecifier("dist/testing/index.d.ts", "../types.js")).toBe("dist/types.d.ts");
  });
});

describe("buildSurface", () => {
  const files: Record<string, string> = {
    "dist/index.d.ts": [
      "/** header */",
      'export { Thing, VERSION, doIt, type Item, type Kind } from "./types.js";',
      'export { hidden as visible } from "./types.js";',
    ].join("\n"),
    "dist/types.d.ts": [
      "/** @moduleStability stable */",
      "export declare class Thing {\n}",
      'export declare const VERSION = "1";',
      "export declare function doIt(x: number): string;",
      "export interface Item {\n    id: string;\n    label?: string;\n}",
      'export type Kind = "a" | "b";',
      "export declare const hidden: boolean;",
    ].join("\n"),
  };
  const readFile = (path: string): string => {
    const found = files[path];
    if (found === undefined) throw new Error(`unexpected read: ${path}`);
    return found;
  };

  test("returns every export sorted by name", () => {
    const [entry] = buildSurface([{ label: ".", file: "dist/index.d.ts" }], readFile);
    expect(entry?.exports.map((e) => e.name)).toEqual([
      "Item",
      "Kind",
      "Thing",
      "VERSION",
      "doIt",
      "visible",
    ]);
  });

  test("carries type-only-ness and the source module", () => {
    const [entry] = buildSurface([{ label: ".", file: "dist/index.d.ts" }], readFile);
    const item = entry?.exports.find((e) => e.name === "Item");
    expect(item?.typeOnly).toBe(true);
    expect(item?.source).toBe("./types.js");
    const thing = entry?.exports.find((e) => e.name === "Thing");
    expect(thing?.typeOnly).toBe(false);
  });

  test("captures the full declaration text, including a multi-line interface body", () => {
    const [entry] = buildSurface([{ label: ".", file: "dist/index.d.ts" }], readFile);
    expect(entry?.exports.find((e) => e.name === "Item")?.declaration).toBe(
      "export interface Item {\n    id: string;\n    label?: string;\n}",
    );
    expect(entry?.exports.find((e) => e.name === "Kind")?.declaration).toBe(
      'export type Kind = "a" | "b";',
    );
  });

  test("looks up an aliased export by its source name", () => {
    const [entry] = buildSurface([{ label: ".", file: "dist/index.d.ts" }], readFile);
    expect(entry?.exports.find((e) => e.name === "visible")?.declaration).toBe(
      "export declare const hidden: boolean;",
    );
  });

  test("includes a locally declared export with source '(local)'", () => {
    const local = {
      "dist/testing/index.d.ts":
        "/** @moduleStability stable */\nexport declare class MockGateway {\n    m(): void;\n}",
    };
    const [entry] = buildSurface(
      [{ label: "./testing", file: "dist/testing/index.d.ts" }],
      (p) => local[p as keyof typeof local] ?? "",
    );
    expect(entry?.exports).toEqual([
      {
        name: "MockGateway",
        typeOnly: false,
        source: "(local)",
        declaration: "export declare class MockGateway {\n    m(): void;\n}",
        deprecated: null,
        stability: "stable",
      },
    ]);
  });

  test("marks an export whose declaration cannot be found rather than dropping it", () => {
    const broken = {
      "dist/index.d.ts": 'export { Missing } from "./types.js";',
      "dist/types.d.ts": "/** @moduleStability stable */\nexport declare const Other: string;",
    };
    const [entry] = buildSurface(
      [{ label: ".", file: "dist/index.d.ts" }],
      (p) => broken[p as keyof typeof broken] ?? "",
    );
    expect(entry?.exports[0]?.declaration).toBe(DECLARATION_NOT_FOUND);
  });

  test("throws rather than silently indexing a truncated declaration when a target module's generic constraint contains braces", () => {
    // Same mis-split as parseBarrel's "generic constraint contains braces" case above,
    // but on the *target* module side: declarationsOf must refuse this too, not just
    // parseBarrel on the barrel side. Before this guard, `declarationsOf` recorded
    // `Box`'s declaration truncated at the constraint's `}` (silently dropping the body
    // and `AFTER` entirely) because the barrel-only STATEMENT_START rule (requiring
    // "export"/"import"/"declare") was deliberately not applied here — target modules
    // legitimately contain unexported internals that rule would wrongly reject.
    const broken = {
      "dist/index.d.ts": 'export { Box } from "./types.js";',
      "dist/types.d.ts":
        "export interface Box<T extends { id: string }> {\n" +
        "    value: T;\n" +
        "    secret: string;\n" +
        "}\n" +
        "export declare const AFTER: number;",
    };
    expect(() =>
      buildSurface(
        [{ label: ".", file: "dist/index.d.ts" }],
        (p) => broken[p as keyof typeof broken] ?? "",
      ),
    ).toThrow(/does not begin with an identifier/);
  });

  test("still finds a re-exported declaration when the target module also has an unexported internal type and a bare `export {}` marker", () => {
    // Mirrors the real shape of dist/crypto/verify-signature.d.ts: an unexported
    // internal type alias used only by a signature, plus a trailing `export {};`
    // module marker. Neither should be mistaken for a mis-split fragment.
    const files = {
      "dist/index.d.ts": 'export { Public } from "./types.js";',
      "dist/types.d.ts":
        "/** @moduleStability stable */\n" +
        "type InternalHelper = {\n    id: string;\n};\n" +
        "export declare const Public: InternalHelper;\n" +
        "export {};",
    };
    const [entry] = buildSurface(
      [{ label: ".", file: "dist/index.d.ts" }],
      (p) => files[p as keyof typeof files] ?? "",
    );
    expect(entry?.exports).toEqual([
      {
        name: "Public",
        typeOnly: false,
        source: "./types.js",
        declaration: "export declare const Public: InternalHelper;",
        deprecated: null,
        stability: "stable",
      },
    ]);
  });
});
