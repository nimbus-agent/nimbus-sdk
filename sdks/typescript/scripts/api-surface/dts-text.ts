/** Reading emitted `.d.ts` text: comments, top-level statements and the names they declare. */

/** Collapse CRLF and lone CR to LF, so a Windows checkout cannot shift the baseline. */
export function normalizeEol(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

/**
 * Remove `//` and block comments, preserving string contents.
 *
 * Newlines inside a block comment are NOT preserved: a multi-line block collapses to
 * nothing, so positions after one do not map onto the original source. That is harmless
 * for this file's callers, which split into statements rather than counting lines — but
 * it is why scripts/cjs-scan.ts blanks comments itself instead of reusing this.
 * String awareness matters: `"https://x"` must not lose its tail.
 */
export function stripComments(src: string): string {
  let out = "";
  let i = 0;
  let inString: string | null = null;

  while (i < src.length) {
    const ch = src.charAt(i);
    const next = src.charAt(i + 1);

    if (inString !== null) {
      out += ch;
      if (ch === "\\") {
        out += next;
        i += 2;
        continue;
      }
      if (ch === inString) inString = null;
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      inString = ch;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "/") {
      while (i < src.length && src.charAt(i) !== "\n") i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (i < src.length && !(src.charAt(i) === "*" && src.charAt(i + 1) === "/")) i += 1;
      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

/** Declarations that end at a closing brace rather than a semicolon. */
const BLOCK_BODIED =
  /^export\s+(?:declare\s+)?(?:abstract\s+)?(?:const\s+)?(?:interface|class|namespace|enum|module)\b/;

/**
 * Split a `.d.ts` into top-level statements. Depth-aware and string-aware, so
 * braces inside a type literal or a string literal type do not end a statement.
 */
export function splitTopLevelStatements(src: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  let inString: string | null = null;

  for (let i = 0; i < src.length; i += 1) {
    const ch = src.charAt(i);

    if (inString !== null) {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === inString) inString = null;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      inString = ch;
      continue;
    }

    if (ch === "{" || ch === "(" || ch === "[") {
      depth += 1;
      continue;
    }

    if (ch === "}" || ch === ")" || ch === "]") {
      depth -= 1;
      if (depth === 0 && ch === "}") {
        const candidate = src.slice(start, i + 1).trim();
        if (BLOCK_BODIED.test(candidate)) {
          out.push(candidate);
          start = i + 1;
        }
      }
      continue;
    }

    if (ch === ";" && depth === 0) {
      out.push(src.slice(start, i + 1).trim());
      start = i + 1;
    }
  }

  const tail = src.slice(start).trim();
  if (tail.length > 0) out.push(tail);

  return out.filter((statement) => statement.length > 0);
}

// `const\s+enum` must precede the bare `const` alternative: alternation is tried
// left-to-right, and if `const` matched alone first, the whole regex would already
// have a complete match (`enum` satisfies the identifier-name capture group) before
// ever backtracking to try the longer alternative — reading "enum" as the name of a
// `const enum` declaration instead of skipping past it.
const DECLARED_NAME =
  /^export\s+(?:declare\s+)?(?:abstract\s+)?(?:const\s+enum|const|let|var|function|class|interface|type|enum|namespace|module)\s+([A-Za-z_$][\w$]*|"[^"]*"|'[^']*')/;

/** The name a top-level declaration introduces, or null if it is not a declaration. */
export function declaredNameOf(statement: string): string | null {
  const match = DECLARED_NAME.exec(statement.replace(/\s+/g, " ").trim());
  return match?.[1] ?? null;
}
export const FROM_CLAUSE = /^export\s+(type\s+)?\{([\s\S]*)\}\s*from\s*["']([^"']+)["']\s*;?$/;
export const ALIASED = /^(\S+)\s+as\s+(\S+)$/;

/**
 * Every name a from-clause re-export statement makes available to a consumer — the
 * alias if one is given, otherwise the bare specifier, in clause order — or `[]` if
 * the first statement in `text` is not a from-clause. This is per-clause, not
 * per-name: `export { a, b } from "./t.js"` returns `["a", "b"]` with no way to tell
 * them apart, so a caller cannot assume the granularity of a single declared name.
 *
 * Used so a `@deprecated` marker placed directly above a barrel re-export clause (e.g.
 * `export { oldThing } from "./old.js"`) still attaches to the name every consumer
 * imports, even though `declaredNameOf` — which only recognizes declarations, not
 * re-export clauses — returns null for that statement. `collectDeprecations` only
 * attaches the marker when this returns exactly one name; a multi-name result means
 * the marker's target is ambiguous, not that it applies to all of them.
 */
export function reexportedNamesOf(text: string): string[] {
  const [statement] = splitTopLevelStatements(stripComments(text));
  if (statement === undefined) return [];

  const clause = FROM_CLAUSE.exec(statement);
  if (clause === null) return [];

  const body = clause[2] ?? "";
  const names: string[] = [];
  for (const raw of body.split(",")) {
    const specifier = raw.trim();
    if (specifier.length === 0) continue;
    const bare = specifier.replace(/^type\s+/, "").trim();
    const aliased = ALIASED.exec(bare);
    names.push(aliased !== null ? (aliased[2] ?? bare) : bare);
  }
  return names;
}
