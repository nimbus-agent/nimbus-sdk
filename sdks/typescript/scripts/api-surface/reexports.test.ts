import { describe, expect, test } from "bun:test";
import { buildSurface, DECLARATION_NOT_FOUND, type SurfaceExport } from "../api-surface.ts";

/** The surface of one `.` barrel over an in-memory `dist/`. */
function surfaceOf(files: Record<string, string>): SurfaceExport[] {
  const [entry] = buildSurface([{ label: ".", file: "dist/index.d.ts" }], (path) => {
    const found = files[path];
    if (found === undefined) throw new Error(`unexpected read: ${path}`);
    return found;
  });
  return entry?.exports ?? [];
}

describe("buildSurface — a module that re-exports from modules of its own", () => {
  const files = {
    "dist/index.d.ts": 'export { type Row, sum as total } from "./table.js";',
    "dist/table.d.ts": [
      "/** @moduleStability stable */",
      'export type { Row } from "./table/row.js";',
      'export { add as sum } from "./table/math.js";',
    ].join("\n"),
    "dist/table/row.d.ts": "/** @moduleStability frozen */\nexport type Row = string;",
    "dist/table/math.d.ts": [
      "/** @moduleStability experimental */",
      "/** @deprecated Use addAll. */",
      "export declare function add(a: number): number;",
    ].join("\n"),
  };

  test("records the declaration under the module the barrel names", () => {
    expect(surfaceOf(files)).toEqual([
      {
        name: "Row",
        typeOnly: true,
        source: "./table.js",
        declaration: "export type Row = string;",
        deprecated: null,
        stability: "frozen",
      },
      {
        name: "total",
        typeOnly: false,
        source: "./table.js",
        declaration: "export declare function add(a: number): number;",
        deprecated: "Use addAll.",
        stability: "experimental",
      },
    ]);
  });

  test("keeps a marker on the re-export clause when the declaration has none", () => {
    const [only] = surfaceOf({
      "dist/index.d.ts": 'export { a } from "./facade.js";',
      "dist/facade.d.ts": [
        "/** @moduleStability stable */",
        "/** @deprecated Gone soon. */",
        'export { a } from "./own.js";',
      ].join("\n"),
      "dist/own.d.ts": "/** @moduleStability stable */\nexport declare const a: number;",
    });
    expect(only?.deprecated).toBe("Gone soon.");
  });

  test("takes the tier from the defining module, never from the one that forwards it", () => {
    expect(() =>
      surfaceOf({
        "dist/index.d.ts": 'export { a } from "./facade.js";',
        "dist/facade.d.ts": '/** @moduleStability stable */\nexport { a } from "./own.js";',
        "dist/own.d.ts": "export declare const a: number;",
      }),
    ).toThrow(/dist\/own\.d\.ts has no @moduleStability tag/);
  });

  test("follows a chain that passes one module twice, under two names", () => {
    const [only] = surfaceOf({
      "dist/index.d.ts": 'export { X } from "./a.js";',
      "dist/a.d.ts": [
        "/** @moduleStability stable */",
        'export { Y as X } from "./b.js";',
        'export { Real as Z } from "./c.js";',
      ].join("\n"),
      "dist/b.d.ts": '/** @moduleStability stable */\nexport { Z as Y } from "./a.js";',
      "dist/c.d.ts": "/** @moduleStability frozen */\nexport interface Real {}",
    });
    expect(only?.declaration).toBe("export interface Real {}");
    expect(only?.stability).toBe("frozen");
  });

  test("ends a re-export cycle as a declaration not found", () => {
    const [only] = surfaceOf({
      "dist/index.d.ts": 'export { a } from "./x.js";',
      "dist/x.d.ts": '/** @moduleStability stable */\nexport { a } from "./y.js";',
      "dist/y.d.ts": '/** @moduleStability stable */\nexport { a } from "./x.js";',
    });
    expect(only?.declaration).toBe(DECLARATION_NOT_FOUND);
  });
});
