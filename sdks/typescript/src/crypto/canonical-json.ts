/**
 * Deterministic JSON canonicalization for extension manifests.
 *
 * @moduleStability stable
 *
 * Used as the input to Ed25519 manifest signing (T2 PR 2 / I16). The signed
 * bytes are the manifest with the `signature` field stripped, re-serialized
 * via the rules below. Signing and verifying both call into this module so
 * the byte sequences match exactly.
 *
 * Rules:
 * - Object keys sorted in lexicographic UTF-16 code-unit order (JS `Array.sort` default).
 * - String VALUES Unicode-normalized to NFC so semantically-equal strings
 *   yield identical bytes regardless of how the source editor encoded them.
 *   Object KEYS are NOT normalized — the publisher signs them byte-for-byte
 *   as serialized.
 * - Integer numbers only (manifests have no floating-point fields).
 * - No whitespace; UTF-8 encoded.
 * - Recursion capped at MAX_DEPTH (32) — real manifests have depth ≤ 4; the
 *   cap defends against a maliciously crafted manifest blowing the stack.
 *
 * Preconditions: callers pass values produced by `JSON.parse`. That domain
 * guarantees no cycles, no undefined / function / symbol values, no NaN /
 * Infinity. The thrown error classes below are defensive for callers that
 * violate the precondition (e.g. constructing the input in-memory).
 */

/**
 * @deprecated since 1.32.0 — use `CanonicalizationError` from `@nimbus-dev/sdk/signing`
 * instead, which implements `docs/spec/signing/v1/canonical-json.md` with a single
 * closed error type in place of one class per failure mode. This class is thrown for
 * a *finite* non-integer (e.g. `1.5`), which the new surface classifies as reason
 * `"non-integer-number"` — the same mapping. It is also thrown for `NaN` and
 * `±Infinity`, because `Number.isInteger` is false for those too; the new surface
 * classifies a non-finite value as `"number-out-of-range"` instead, not
 * `"non-integer-number"`, so a migrating caller must branch on finiteness, not on
 * this class alone. May be removed in 2.0.0, no earlier than the release after next —
 * see docs/DEPRECATION-POLICY.md.
 */
export class NonIntegerNumberInManifest extends Error {
  override readonly name = "NonIntegerNumberInManifest";
}
/**
 * @deprecated since 1.32.0 — use `CanonicalizationError` (reason
 * `"unsupported-type"`) from `@nimbus-dev/sdk/signing` instead, which implements
 * `docs/spec/signing/v1/canonical-json.md` with a single closed error type in place of
 * one class per failure mode. May be removed in 2.0.0, no earlier than the
 * release after next — see docs/DEPRECATION-POLICY.md.
 */
export class UnsupportedManifestValueType extends Error {
  override readonly name = "UnsupportedManifestValueType";
}
/**
 * @deprecated since 1.32.0 — use `CanonicalizationError` (reason
 * `"nesting-too-deep"`) from `@nimbus-dev/sdk/signing` instead, which implements
 * `docs/spec/signing/v1/canonical-json.md` with a single closed error type in place of
 * one class per failure mode. May be removed in 2.0.0, no earlier than the
 * release after next — see docs/DEPRECATION-POLICY.md.
 */
export class ManifestNestedTooDeep extends Error {
  override readonly name = "ManifestNestedTooDeep";
}

const MAX_DEPTH = 32;

/**
 * @deprecated since 1.32.0 — use `canonicalize` from `@nimbus-dev/sdk/signing`,
 * which implements `docs/spec/signing/v1/canonical-json.md`. This function sorts keys in
 * UTF-16 code-unit order, which disagrees with the Python and Go bindings for any key
 * containing an astral character (RFC-0020 §2.1), and normalizes string values to NFC,
 * which the new surface drops entirely (RFC-0020 §3). **The NFC call is the most
 * important migration hazard**: this function applies `value.normalize("NFC")` to
 * every string value, so a non-NFC input (e.g. `"é"`, "e" + combining acute)
 * canonicalizes to different bytes than `@nimbus-dev/sdk/signing`'s byte-preserving
 * `canonicalize` produces for the same input — a signature made against one surface's
 * output will not verify against the other's for any manifest containing a non-NFC
 * string. There is no reason token for this: it is a difference in output bytes, not
 * a rejection. This function also throws `NonIntegerNumberInManifest` for `NaN` and
 * `±Infinity`, which the new surface classifies as `"number-out-of-range"`, not
 * `"non-integer-number"` — see that class's own doc. May be removed in 2.0.0, no
 * earlier than the release after next — see docs/DEPRECATION-POLICY.md.
 */
export function canonicalize(value: unknown, depth = 0): string {
  if (depth > MAX_DEPTH) throw new ManifestNestedTooDeep(); // NOSONAR S1874: throwing this deprecated class is this deprecated function's contract; the replacement throws CanonicalizationError
  if (value === null) return "null";
  if (value === true) return "true";
  if (value === false) return "false";
  if (typeof value === "string") {
    return JSON.stringify(value.normalize("NFC"));
  }
  if (typeof value === "number") {
    if (!Number.isInteger(value)) throw new NonIntegerNumberInManifest(); // NOSONAR S1874: throwing this deprecated class is this deprecated function's contract; the replacement throws CanonicalizationError
    return String(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalize(v, depth + 1)).join(",")}]`; // NOSONAR S1874: the deprecated function recursing into itself; the replacement emits different bytes
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    // An object's keys are distinct, so the comparator never sees two equal ones.
    const keys = Object.keys(obj).sort((a, b) => (a < b ? -1 : 1));
    return (
      "{" +
      keys.map((k) => `${JSON.stringify(k)}:${canonicalize(obj[k], depth + 1)}`).join(",") + // NOSONAR S1874: the deprecated function recursing into itself; the replacement emits different bytes
      "}"
    );
  }
  throw new UnsupportedManifestValueType(); // NOSONAR S1874: throwing this deprecated class is this deprecated function's contract; the replacement throws CanonicalizationError
}

/**
 * @deprecated since 1.32.0 — use `canonicalizeManifest` from `@nimbus-dev/sdk/signing`,
 * which implements `docs/spec/signing/v1/canonical-json.md`. This function sorts keys in
 * UTF-16 code-unit order, which disagrees with the Python and Go bindings for any key
 * containing an astral character (RFC-0020 §2). It also normalizes every string value
 * to NFC via the `canonicalize` it calls, where the new surface is byte-preserving and
 * does not normalize — a non-NFC field produces different canonical bytes on the two
 * surfaces, so a signature made on one will not verify on the other. May be removed
 * in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.
 */
export function canonicalizeManifest(manifest: object): Uint8Array {
  const clone: Record<string, unknown> = { ...(manifest as Record<string, unknown>) };
  delete clone["signature"];
  return new TextEncoder().encode(canonicalize(clone)); // NOSONAR S1874: legacy signatures cover the NFC bytes only this deprecated canonicalize emits; the replacement's differ
}
