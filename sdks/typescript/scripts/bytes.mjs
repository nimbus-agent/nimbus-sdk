/**
 * Byte encodings the conformance runners share.
 *
 * Plain ESM rather than TypeScript because `ed25519-node.mjs` runs under plain Node, with no
 * build step.
 */

/**
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * @param {string} s
 * @returns {Uint8Array}
 */
export const fromHex = (s) =>
  new Uint8Array((s.match(/../g) ?? []).map((pair) => Number.parseInt(pair, 16)));

/**
 * The number of bytes a text takes as UTF-8.
 *
 * @param {string} value
 * @returns {number}
 */
export const utf8Length = (value) => new TextEncoder().encode(value).length;
