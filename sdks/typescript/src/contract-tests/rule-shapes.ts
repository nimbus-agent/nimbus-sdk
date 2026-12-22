/**
 * What a manifest rule is, and the builders and blankness test the rules share.
 *
 * @moduleStability frozen
 */

/**
 * Blankness, defined rather than delegated.
 *
 * No two languages' trim functions agree: JavaScript's removes U+FEFF and not U+0085,
 * Python's does the reverse. A contract that says "trimmed" and leaves it there cannot be
 * implemented identically twice, so the set is written out — Unicode `White_Space` plus
 * U+FEFF — and published in `docs/spec/rules/v1/`. U+200B ZERO WIDTH SPACE is deliberately
 * outside it: invisible, but a character.
 */
const ALL_BLANK = /^[\p{White_Space}\uFEFF]*$/u;

/** The single-character form of {@link ALL_BLANK}'s class, for the scan in `trimBlank`. */
const BLANK_CHAR = /[\p{White_Space}\uFEFF]/u;

export function isNonBlankString(v: unknown): v is string {
  return typeof v === "string" && !ALL_BLANK.test(v);
}

/**
 * An invalid entry, spelled for a violation message, without throwing.
 *
 * Not `String(entry)`: parsed JSON can hand over `{"toString": null}`, a plain object whose
 * conversion throws, and `validateManifest` promises never to. Objects are named by kind — their
 * contents are the manifest's, already reachable through the violation's `path`.
 */
export function describeEntry(entry: unknown): string {
  if (typeof entry === "object" && entry !== null) {
    return Array.isArray(entry) ? "an array" : "an object";
  }
  return typeof entry === "function" ? "a function" : String(entry);
}

/**
 * Append without spreading. `push(...items)` passes every item as an argument, and one violation
 * per entry of a parsed list can exceed the engine's argument limit (near 150,000 on Node), which
 * would turn a report into a RangeError.
 */
export function appendAll<T>(target: T[], items: readonly T[]): void {
  for (const item of items) {
    target.push(item);
  }
}

/**
 * Trim the blank set from both ends, in one linear scan per end.
 *
 * Spelled as a scan rather than the obvious `/^BLANK+|BLANK+$/g` replace because that
 * pattern's second alternative is unanchored at the start: the engine tries it at every
 * position, and at each one inside a blank run it consumes the run greedily and then gives
 * it back a character at a time looking for `$`. That is quadratic in the length of an
 * *interior* run — measured at ~0.8s for 32k spaces and ~3.7s for 64k, doubling to
 * quadruple — and every caller here feeds it an untrusted third-party manifest field.
 *
 * Indexing by code unit is safe for this set specifically: every character in it is BMP and
 * none is a surrogate, so a scan can neither split a surrogate pair nor mistake half of one
 * for a blank. It stops at the first non-blank code unit at each end, which is where a pair
 * would begin.
 */
export function trimBlank(s: string): string {
  let start = 0;
  let end = s.length;
  while (start < end && BLANK_CHAR.test(s.charAt(start))) {
    start += 1;
  }
  while (end > start && BLANK_CHAR.test(s.charAt(end - 1))) {
    end -= 1;
  }
  return s.slice(start, end);
}

/** One violated rule, attributed to the exact location that violated it. */
export interface ManifestViolation {
  /** Registry rule id, e.g. `manifest.permissions.entry`. Normative. */
  readonly rule: string;
  /** JSON Pointer into the manifest, e.g. `/permissions/2`. Normative. */
  readonly path: string;
  /** Human-facing text. Explicitly NOT part of the contract — free to improve. */
  readonly message: string;
}

/**
 * A rule from the published registry, paired with the check that detects it.
 *
 * Exported for `scripts/rules-guard.test.ts`, which asserts this table and
 * `docs/spec/rules/v1/manifest-rules.json` declare the same ids. Deliberately not
 * re-exported by `src/index.ts`, so it stays off the published surface.
 */
export interface ManifestRule {
  readonly id: string;
  readonly field: string;
  /** Rules that cannot meaningfully fire once this one has. See the registry. */
  readonly supersedes?: readonly string[];
  readonly check: (manifest: Record<string, unknown>) => ManifestViolation[];
}

export function requiredStringRule(field: string): ManifestRule {
  const rule = `manifest.${field}.required`;
  return {
    id: rule,
    field,
    check: (manifest) =>
      isNonBlankString(manifest[field])
        ? []
        : [{ rule, path: `/${field}`, message: `manifest.${field} is required` }],
  };
}

export function arrayTypeRule(field: string): ManifestRule {
  const rule = `manifest.${field}.type`;
  return {
    id: rule,
    field,
    supersedes: [`manifest.${field}.entry`],
    check: (manifest) =>
      Array.isArray(manifest[field])
        ? []
        : [{ rule, path: `/${field}`, message: `manifest.${field} must be an array` }],
  };
}

export function arrayEntryRule(field: string, allowed: ReadonlySet<string>): ManifestRule {
  const rule = `manifest.${field}.entry`;
  return {
    id: rule,
    field,
    check: (manifest) => {
      const value = manifest[field];
      if (!Array.isArray(value)) {
        return [];
      }
      const violations: ManifestViolation[] = [];
      for (let i = 0; i < value.length; i++) {
        const entry: unknown = value[i];
        if (typeof entry === "string" && allowed.has(entry)) {
          continue;
        }
        violations.push({
          rule,
          path: `/${field}/${i}`,
          message: `invalid manifest.${field} entry: ${describeEntry(entry)}`,
        });
      }
      return violations;
    },
  };
}
