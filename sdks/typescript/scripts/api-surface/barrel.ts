/** Parsing an entry point's barrel into its re-exports and its own declarations. */

import {
  ALIASED,
  declaredNameOf,
  FROM_CLAUSE,
  normalizeEol,
  splitTopLevelStatements,
  stripComments,
} from "./dts-text.ts";

/** One name re-exported by a barrel. `name` is what consumers import; `sourceName` is what the target module declares. */
export type ReexportRef = {
  name: string;
  sourceName: string;
  typeOnly: boolean;
  module: string;
};

export type ParsedBarrel = {
  reexports: ReexportRef[];
  /** Full text of declarations the barrel makes itself, e.g. `export declare class MockGateway`. */
  locals: string[];
};

// Matches `export *` and `export type *`, both plain and namespaced (`as ns`) — TS 5.0+
// allows `export type * from "..."` / `export type * as ns from "..."`, and neither form
// is caught by requiring `*` immediately after `export`.
const WILDCARD = /^export\s+(?:type\s+)?\*/;

/** A bare `export {}` (or `export {};`) — a real TypeScript module marker, not an export. */
const BARE_EXPORT_MARKER = /^export\s*\{\s*\}\s*;?$/;

// A legitimate top-level statement in a `.d.ts` barrel always begins with one of these
// three keywords. Anything else is not a construct this extractor declines to support —
// it is evidence that `splitTopLevelStatements` mis-tracked depth and handed us a
// fragment of some other statement (see "Known limitation" in api-surface.ts's header: a
// braced generic constraint, e.g. `<T extends { id: string }>`, is not depth-tracked
// on purpose, so a statement can split mid-declaration). Refusing loudly here, rather
// than falling through to the narrower `/^export\b/` check below, turns that mis-split
// into a clear error naming the offending text instead of a silently dropped export.
const STATEMENT_START = /^(?:export|import|declare)\b/;

/**
 * The names one from-clause re-export statement forwards, or null when `statement` is not one.
 * Throws on a specifier that is not relative.
 */
export function reexportsIn(statement: string): ReexportRef[] | null {
  const clause = FROM_CLAUSE.exec(statement);
  if (clause === null) return null;

  const clauseIsTypeOnly = clause[1] !== undefined;
  const body = clause[2] ?? "";
  const module = clause[3] ?? "";

  // Refused here rather than in resolveSpecifier so the error names the offending
  // statement and no bogus path is ever read. This package is dependency-free: a
  // barrel re-exporting from an external module violates a core constraint, it is
  // not merely a gap in the extractor.
  if (!module.startsWith(".")) {
    throw new Error(
      `re-export from a non-relative specifier is not supported by the API-surface guard: ${statement}\n` +
        "This package is dependency-free — a barrel must not re-export from an external " +
        "module. If that ever changes deliberately, extend scripts/api-surface.ts to resolve it.",
    );
  }

  const refs: ReexportRef[] = [];
  for (const raw of body.split(",")) {
    const specifier = raw.trim();
    if (specifier.length === 0) continue;

    const inlineType = /^type\s+/.test(specifier);
    const bare = specifier.replace(/^type\s+/, "").trim();
    const aliased = ALIASED.exec(bare);

    refs.push({
      name: aliased !== null ? (aliased[2] ?? bare) : bare,
      sourceName: aliased !== null ? (aliased[1] ?? bare) : bare,
      typeOnly: clauseIsTypeOnly || inlineType,
      module,
    });
  }
  return refs;
}

/**
 * Parse an entry-point `.d.ts` into its re-exports and its own declarations.
 *
 * Entry barrels in this package are explicit named re-exports, but
 * `dist/testing/index.d.ts` also declares `MockGateway` locally — both forms
 * are part of the published surface and both are captured.
 *
 * Any top-level `export ...` statement that isn't a re-export clause, a
 * recognized local declaration, or a bare `export {}` marker is refused rather
 * than dropped — this catches forms like `export default` and `export =`
 * that this extractor deliberately does not support, without ever silently
 * under-reporting the surface. This refusal is scoped to barrel parsing only:
 * non-barrel modules legitimately contain `import` statements and unexported
 * internal declarations that must not trip it.
 */
export function parseBarrel(text: string): ParsedBarrel {
  const statements = splitTopLevelStatements(stripComments(normalizeEol(text)));
  const reexports: ReexportRef[] = [];
  const locals: string[] = [];

  for (const statement of statements) {
    if (!STATEMENT_START.test(statement)) {
      throw new Error(
        `top-level statement does not start with "export", "import", or "declare": ${statement}\n` +
          "This is not a recognized top-level construct — it is most likely a fragment of a " +
          "preceding declaration that splitTopLevelStatements mis-split (for example a generic " +
          "constraint's braces, `<T extends { ... }>`, which are deliberately not depth-tracked). " +
          "A barrel parser must never silently drop part of a declaration.",
      );
    }

    if (WILDCARD.test(statement)) {
      throw new Error(
        `wildcard re-export is not supported by the API-surface guard: ${statement}\n` +
          "Replace it with explicit named re-exports, or extend scripts/api-surface.ts " +
          "deliberately — a wildcard would silently under-report the published surface.",
      );
    }

    const forwarded = reexportsIn(statement);
    if (forwarded !== null) {
      reexports.push(...forwarded);
      continue;
    }

    if (BARE_EXPORT_MARKER.test(statement)) continue;

    const localName = declaredNameOf(statement);
    if (localName !== null) {
      locals.push(statement);
      continue;
    }

    if (/^export\b/.test(statement)) {
      throw new Error(
        `unrecognized export form is not supported by the API-surface guard: ${statement}\n` +
          "Extend scripts/api-surface.ts deliberately to handle it — a barrel parser must " +
          "never silently drop an export from the published surface.",
      );
    }
  }

  return { reexports, locals };
}
