/** The JSDoc tags the golden records for each export: `@deprecated` and the stability tier. */

import { declaredNameOf, normalizeEol, reexportedNamesOf } from "./dts-text.ts";

/** A JSDoc block, its `@deprecated` message, and everything after it. */
const JSDOC_BLOCK = /\/\*\*([\s\S]*?)\*\//g;

/** Anything that can precede the declaration a JSDoc block annotates. */
const SKIPPABLE_BEFORE_DECLARATION = /^(?:\s|\/\/[^\n]*\n|\/\*(?!\*)[\s\S]*?\*\/)*/;

/**
 * Map each declared name to its `@deprecated` message, for declarations that carry one.
 *
 * Runs on the RAW module text, before `stripComments` — the deprecation marker lives in
 * a comment, so by the time the rest of the extractor sees a module the marker is gone.
 * Without this, deprecating an export would produce no diff in the golden file, and the
 * one contract change the deprecation policy governs would be the one the contract guard
 * cannot see.
 *
 * The message stops at the next JSDoc tag: tsc emits multi-tag blocks verbatim, so a
 * `@deprecated` followed by `@param` would otherwise swallow it.
 *
 * A block that sits above a from-clause re-export (rather than a declaration) is also
 * recorded, but only when that clause exports exactly one name — see
 * `reexportedNamesOf`. A clause exporting more than one name (`export { a, b } from
 * "./t.js"`) makes the marker's target genuinely ambiguous: there is no way to tell
 * which of `a` or `b` it was meant for, so it is attached to neither rather than
 * guessed or applied to all of them. This is the barrel-clause case; `buildSurface`
 * still prefers a marker found in the source module itself when both exist.
 */
export function collectDeprecations(rawText: string): Map<string, string> {
  const text = normalizeEol(rawText);
  const found = new Map<string, string>();

  JSDOC_BLOCK.lastIndex = 0;
  let block = JSDOC_BLOCK.exec(text);
  while (block !== null) {
    const body = block[1] ?? "";
    const message = deprecationMessage(body);
    if (message !== null) {
      const after = text.slice(block.index + block[0].length);
      const declaration = after.replace(SKIPPABLE_BEFORE_DECLARATION, "");
      const name = declaredNameOf(declaration);
      if (name !== null) {
        found.set(name, message);
      } else {
        const reexported = reexportedNamesOf(declaration);
        // Exactly one name: unambiguous, attach the marker. Zero or several: either
        // this isn't a from-clause at all, or it is one covering multiple names — in
        // both cases there is no single name to safely attach the marker to.
        const only = reexported.length === 1 ? reexported[0] : undefined;
        if (only !== undefined) found.set(only, message);
      }
    }
    block = JSDOC_BLOCK.exec(text);
  }

  return found;
}

/** The three stability tiers. No other value is valid, and there is no default. */
export type Tier = "frozen" | "stable" | "experimental";

const TIERS: readonly string[] = ["frozen", "stable", "experimental"];

/** A module's default tier and its per-export overrides. */
export type ModuleStability = { module: Tier | null; overrides: Map<string, Tier> };

/**
 * The single-word value of `tag` in a JSDoc body, or null when the tag is absent.
 *
 * Global, not just anchored: a body carrying `@tag` twice is not "the first one wins" —
 * it is rejected the same way two `@moduleStability` blocks in one module already are.
 * A non-global regex here would silently keep only the first match, which is the
 * within-block hole that made the cross-block duplicate check (`moduleTier !== null`,
 * below) inconsistent — two tags a line apart failed, two tags in the same block did
 * not.
 */
function tagWord(body: string, tag: string): string | null {
  const re = new RegExp(`(?<=^|\\s)@${tag}\\s+(\\S+)`, "g");
  const words: string[] = [];
  let match = re.exec(body);
  while (match !== null) {
    words.push(match[1] ?? "");
    match = re.exec(body);
  }
  if (words.length > 1) {
    throw new Error(`more than one @${tag} tag in a single JSDoc block`);
  }
  return words[0] ?? null;
}

function asTier(value: string, tag: string): Tier {
  if (!TIERS.includes(value)) {
    throw new Error(`@${tag} has unknown tier "${value}" — expected one of ${TIERS.join(", ")}`);
  }
  return value as Tier;
}

/**
 * A module's `@moduleStability` default and every `@stability` override in it.
 *
 * TWO tags rather than one distinguished by position, and that is load-bearing. This
 * runs on `dist/`, and `tsc` emits a module's file-level JSDoc block immediately
 * adjacent to the first declaration with no blank line — verified against
 * `dist/icalendar.d.ts`, where the block ends at line 14 and `export interface
 * ParsedEvent` begins at line 15. So `declaredNameOf` returns `ParsedEvent` for the
 * module's own docblock, and any rule of the form "a tag annotating no declaration is
 * the module default" would silently attribute it to whichever export is declared
 * first.
 *
 * A `@stability` block that sits above a from-clause re-export (rather than a
 * declaration) is also resolved, but only when that clause exports exactly one name —
 * mirroring `collectDeprecations`'s identical fallback to `reexportedNamesOf`, for the
 * identical reason. `declaredNameOf` returns null for a re-export clause such as
 * `export { Source as Public } from "./source.js";`, so without this fallback a
 * `@stability` tag above one is silently dropped and that export quietly inherits its
 * source module's tier instead of the override. A clause naming more than one export
 * (`export { a, b } from "./t.js"`) is left unresolved rather than guessed: there is no
 * way to tell which of `a` or `b` the tag was meant for.
 */
export function collectStability(rawText: string): ModuleStability {
  const text = normalizeEol(rawText);
  const overrides = new Map<string, Tier>();
  let moduleTier: Tier | null = null;

  JSDOC_BLOCK.lastIndex = 0;
  let block = JSDOC_BLOCK.exec(text);
  while (block !== null) {
    const body = block[1] ?? "";

    const moduleWord = tagWord(body, "moduleStability");
    if (moduleWord !== null) {
      if (moduleTier !== null) {
        throw new Error("more than one @moduleStability tag in a single module");
      }
      moduleTier = asTier(moduleWord, "moduleStability");
    }

    const exportWord = tagWord(body, "stability");
    if (exportWord !== null) {
      const after = text.slice(block.index + block[0].length);
      const declaration = after.replace(SKIPPABLE_BEFORE_DECLARATION, "");
      const name = declaredNameOf(declaration);
      if (name !== null) {
        overrides.set(name, asTier(exportWord, "stability"));
      } else {
        const reexported = reexportedNamesOf(declaration);
        // Exactly one name: unambiguous, attach the override. Zero or several: either
        // this isn't a from-clause at all, or it covers multiple names — in both cases
        // there is no single name to safely attach the override to.
        const only = reexported.length === 1 ? reexported[0] : undefined;
        if (only !== undefined) overrides.set(only, asTier(exportWord, "stability"));
      }
    }

    block = JSDOC_BLOCK.exec(text);
  }

  return { module: moduleTier, overrides };
}

// A tag begins at an `@word` preceded by whitespace (including a newline) or by the
// start of the body — never when it directly follows a non-whitespace character. That
// is how TypeScript's own JSDoc parser recognizes a tag, which is why tsc emits these
// shapes at all, and it is what keeps an embedded address like `` `foo@bar` `` from
// being mistaken for a tag boundary: the `@` there follows the letter `o`, not
// whitespace. Operating on tag *positions* in the raw body, rather than scanning
// line by line, is what lets a tag be found (or ended) mid-line as well as at a line
// start — `/** @since 1.0 @deprecated ... */` and `/** @deprecated ... @param ... */`
// both depend on this.
const TAG_START = /(?<=^|\s)@([A-Za-z]\w*)/g;

/**
 * The text of a JSDoc body's `@deprecated` tag, or null if it has none.
 *
 * The message runs from the end of the `@deprecated` tag's name to the start of the
 * next tag or the end of the body, whichever comes first — whether or not JSDoc knows
 * that next tag. That matches how JSDoc itself parses: any recognized tag start ends
 * the previous tag's text. Matching against a whitelist of known tags instead would
 * absorb an unrecognized one and surprise anyone who knows JSDoc.
 *
 * A `@deprecated` tag whose following declaration is not exported is dropped, because
 * `declaredNameOf` returns null for it. That is correct: a non-exported declaration is
 * not part of the public surface, so its deprecation state is not this guard's
 * business. `dist/` contains one today — `type SignedManifestShape` — so treating this
 * as an error would fail on real output.
 */
function deprecationMessage(body: string): string | null {
  const tags: { start: number; end: number; name: string }[] = [];
  TAG_START.lastIndex = 0;
  let match = TAG_START.exec(body);
  while (match !== null) {
    tags.push({ start: match.index, end: match.index + match[0].length, name: match[1] ?? "" });
    match = TAG_START.exec(body);
  }

  const depIndex = tags.findIndex((tag) => tag.name === "deprecated");
  if (depIndex === -1) return null;
  const deprecatedTag = tags[depIndex];
  if (deprecatedTag === undefined) return null;

  const nextTag = tags[depIndex + 1];
  const raw = body.slice(deprecatedTag.end, nextTag?.start ?? body.length);

  return raw
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s?/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
