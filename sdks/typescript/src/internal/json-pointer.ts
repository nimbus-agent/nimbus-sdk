/**
 * RFC 6901 JSON Pointer escaping.
 *
 * Internal. Never re-exported from an entry point, so it stays off the published surface.
 *
 * @moduleStability experimental
 */

/**
 * RFC 6901 §3 token-escaping for a JSON Pointer segment: `~` becomes `~0` and `/` becomes
 * `~1`, `~` first so the `~0` it introduces is never re-escaped by the second pass. Apply it
 * to every caller-controlled key that lands in a path: a member literally named `a/b` must
 * render as `/a~1b`, never `/a/b`, which reads as a nested member that was never sent.
 */
export const escapePointerToken = (token: string): string =>
  token.replaceAll("~", "~0").replaceAll("/", "~1");
