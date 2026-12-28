/**
 * ASCII-only text operations.
 *
 * Internal. Never re-exported from an entry point, so it stays off the published surface.
 *
 * @moduleStability experimental
 */

/**
 * Case folding, spelled out in ASCII.
 *
 * `toLowerCase` is the most locale- and Unicode-table-dependent operation a contract check
 * could perform, and published as contract it is a trap: Java's is locale-sensitive by default
 * (under a Turkish locale "QUERIES" folds to "querıes", which segments as `quer`+`es`), and
 * Go's uses *simple* case mapping where JavaScript, Python and Rust use *full* (so U+0130
 * becomes "i" there and "i"+U+0307 here).
 *
 * Mapping only U+0041–U+005A needs no tables, has no locale, and admits no simple-versus-full
 * question. A scan of U+0080–U+10FFFF finds exactly two code points whose lowercase mapping
 * reaches ASCII — U+0130 and U+212A — so that is the entire difference.
 *
 * It also preserves length, in UTF-16 units, code points and bytes, so an index found in the
 * folded string is valid in the original. `toLowerCase` does not: U+0130 is the one code point
 * whose JavaScript lowercase is longer than itself. The two obvious ports are wrong in opposite
 * directions: Python's `.lower()` expands it as JavaScript does, and Go's `strings.ToLower`
 * contracts it.
 */
export function foldAscii(value: string): string {
  // `codePointAt`/`fromCodePoint` rather than the `charCode` pair purely to keep the
  // surrogate-unsafe APIs out of the file. The match is `[A-Z]`, so the argument is always
  // one ASCII code unit and the two spellings are identical here.
  return value.replace(/[A-Z]/g, (c) => String.fromCodePoint((c.codePointAt(0) ?? 0) + 32));
}
