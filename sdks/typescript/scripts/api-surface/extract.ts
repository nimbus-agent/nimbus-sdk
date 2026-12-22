/** From the `exports` map to every entry point's exports, each with its declaration and tier. */

import { dirname, join } from "node:path";
import { parseBarrel } from "./barrel.ts";
import {
  collectDeprecations,
  collectStability,
  type ModuleStability,
  type Tier,
} from "./doc-tags.ts";
import {
  declaredNameOf,
  normalizeEol,
  splitTopLevelStatements,
  stripComments,
} from "./dts-text.ts";

export type EntryPoint = { label: string; file: string };

export type SurfaceExport = {
  name: string;
  typeOnly: boolean;
  /** The module specifier it came from, or `(local)` if the barrel declares it. */
  source: string;
  declaration: string;
  /** The `@deprecated` message, or null when the export is not deprecated. */
  deprecated: string | null;
  /** The resolved tier: the module's `@moduleStability`, or a `@stability` override. */
  stability: Tier;
};

export type EntrySurface = { label: string; exports: SurfaceExport[] };

export type ReadFile = (path: string) => string;

/**
 * Ordinal (UTF-16 code-unit) string comparison, for use with `Array#sort`.
 *
 * Deliberately not `String#localeCompare`: locale collation is ICU-dependent
 * and can order the same two strings differently across machines and Node
 * builds, which would make the golden file's section order non-deterministic
 * across the platforms it must be byte-identical on.
 */
function ordinalCompare(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Derive the entry points from the `exports` map rather than hardcoding them, so
 * adding an entry point automatically brings it under the guard. The public
 * surface cannot be widened without this noticing.
 */
export function collectEntryPoints(packageJsonText: string): EntryPoint[] {
  const parsed: unknown = JSON.parse(packageJsonText);
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("package.json did not parse to an object");
  }

  const exportsField = (parsed as Record<string, unknown>)["exports"];
  if (typeof exportsField !== "object" || exportsField === null) {
    throw new Error("package.json has no exports map; the API-surface guard needs one");
  }

  const entries: EntryPoint[] = [];
  for (const [label, value] of Object.entries(exportsField as Record<string, unknown>)) {
    if (typeof value !== "object" || value === null) {
      throw new Error(
        `exports["${label}"] is not a conditions object with a "types" entry; the ` +
          "API-surface guard cannot derive a declaration file from it. Extend " +
          "scripts/api-surface.ts deliberately if this entry point is intentional — " +
          "a non-object exports target must not be silently skipped.",
      );
    }
    const types = (value as Record<string, unknown>)["types"];
    if (typeof types !== "string") {
      throw new Error(
        `exports["${label}"] has no "types" condition; the API-surface guard needs one`,
      );
    }
    entries.push({ label, file: types.replace(/^\.\//, "") });
  }

  entries.sort((a, b) => ordinalCompare(a.label, b.label));
  return entries;
}

/**
 * Resolve a `./x.js` specifier against its importer to the sibling `.d.ts`, always with `/`.
 *
 * Deliberately operates on repo-relative paths and stays pure: absolute paths here
 * would leak machine-specific strings into the golden file. `parseBarrel` has already
 * guaranteed the specifier is relative.
 */
export function resolveSpecifier(fromFile: string, specifier: string): string {
  const resolved = join(dirname(fromFile), specifier.replace(/\.js$/, ".d.ts"));
  return resolved.split("\\").join("/");
}

// A legitimate top-level statement — in a barrel *or* in a target module — always
// begins with an identifier/keyword character, a `///` triple-slash directive, or is
// a lone stray `;`. Anything else (a stray `>`, `}`, `)`, or similar leftover
// punctuation) is evidence that splitTopLevelStatements mis-tracked depth and handed
// us a fragment of some other statement — see "Known limitation" in api-surface.ts's header:
// a braced generic constraint, e.g. `<T extends { id: string }>`, is not depth-tracked
// on purpose, so a statement can split mid-declaration.
//
// This is deliberately weaker than STATEMENT_START above (which requires
// "export"/"import"/"declare"): a target module legitimately contains unexported
// internal declarations (`interface Foo {}`, `type X = ...`) and bare `export {}`
// markers that STATEMENT_START's rule would wrongly reject, but that still begin with
// a normal identifier/keyword character and so pass this check.
const VALID_DECLARATION_START = /^(?:[A-Za-z_$]|\/\/\/|;$)/;

/** Index a module's top-level declarations by the name each introduces. */
function declarationsOf(text: string, file: string): Map<string, string> {
  const declarations = new Map<string, string>();
  for (const statement of splitTopLevelStatements(stripComments(normalizeEol(text)))) {
    if (!VALID_DECLARATION_START.test(statement)) {
      throw new Error(
        `top-level statement in "${file}" does not begin with an identifier, a "///" ` +
          `directive, or a lone ";": ${statement}\n` +
          "This is most likely a fragment of a preceding declaration that " +
          "splitTopLevelStatements mis-split (for example a generic constraint's braces, " +
          "`<T extends { ... }>`, which are deliberately not depth-tracked — see " +
          "api-surface.ts's header). A module parser must never silently index a truncated declaration.",
      );
    }
    const name = declaredNameOf(statement);
    if (name !== null) declarations.set(name, tidy(statement));
  }
  return declarations;
}

/** Trim trailing whitespace per line; interior indentation is kept, and is deterministic. */
function tidy(statement: string): string {
  return statement
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n");
}

/**
 * Placeholder declaration text for a re-export whose source name could not be found in
 * its target module — e.g. a two-hop re-export chain this extractor does not follow.
 * `buildSurface` degrades to this rather than throwing so a single broken entry does not
 * block inspecting the rest of the surface; the CLI below refuses to ever write it into
 * the committed baseline.
 */
export const DECLARATION_NOT_FOUND = "(declaration not found)";

/** One target module's declarations, deprecations, and stability, read once and reused. */
type ModuleIndex = {
  declarations: Map<string, string>;
  deprecations: Map<string, string>;
  stability: ModuleStability;
};

/**
 * Resolve an export's tier: its own `@stability` override if one exists, else its
 * module's `@moduleStability` default. Throws when neither is present — this is the
 * no-default guard: a module reachable from the published surface must declare a tier.
 */
function resolveStability(modulePath: string, name: string, stability: ModuleStability): Tier {
  const resolved = stability.overrides.get(name) ?? stability.module;
  if (resolved === null) {
    throw new Error(
      `${modulePath} has no @moduleStability tag and no @stability override for "${name}".\n` +
        "Every module reachable from the published surface must declare a tier.\n" +
        "Fix: add `/** @moduleStability frozen|stable|experimental */` to the module in " +
        "sdks/typescript/src/, then re-run `bun run build && bun run api:surface`.\n" +
        "See docs/rfcs/0015-tiered-stability.md for which tier applies.",
    );
  }
  return resolved;
}

export function buildSurface(entries: EntryPoint[], readFile: ReadFile): EntrySurface[] {
  return entries.map((entry) => {
    const barrelText = readFile(entry.file);
    const barrel = parseBarrel(barrelText);
    const barrelDeprecations = collectDeprecations(barrelText);
    const barrelStability = collectStability(barrelText);
    const exports: SurfaceExport[] = [];

    for (const statement of barrel.locals) {
      const name = declaredNameOf(statement);
      if (name === null) continue;
      exports.push({
        name,
        typeOnly: false,
        source: "(local)",
        declaration: tidy(statement),
        deprecated: barrelDeprecations.get(name) ?? null,
        stability: resolveStability(entry.file, name, barrelStability),
      });
    }

    const cache = new Map<string, ModuleIndex>();
    for (const ref of barrel.reexports) {
      const target = resolveSpecifier(entry.file, ref.module);
      let index = cache.get(target);
      if (index === undefined) {
        const text = readFile(target);
        index = {
          declarations: declarationsOf(text, target),
          deprecations: collectDeprecations(text),
          stability: collectStability(text),
        };
        cache.set(target, index);
      }
      // The source module's own marker wins when both exist. Falling back to the
      // barrel's deprecation map (keyed by the exported/alias name, not the source
      // name) covers a marker placed directly on the re-export clause — otherwise
      // `declaredNameOf` returning null for that clause would silently drop it, and
      // `docs/api-surface.md` would show no diff for a real deprecation.
      exports.push({
        name: ref.name,
        typeOnly: ref.typeOnly,
        source: ref.module,
        declaration: index.declarations.get(ref.sourceName) ?? DECLARATION_NOT_FOUND,
        deprecated:
          index.deprecations.get(ref.sourceName) ?? barrelDeprecations.get(ref.name) ?? null,
        stability: resolveStability(target, ref.sourceName, index.stability),
      });
    }

    exports.sort((a, b) => ordinalCompare(a.name, b.name));
    return { label: entry.label, exports };
  });
}
