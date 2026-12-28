/**
 * Narrowing an `unknown` value.
 *
 * Internal. Never re-exported from an entry point, so it stays off the published surface.
 *
 * @moduleStability experimental
 */

/** True for a JSON object: not null, not an array. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** `value` when {@link isRecord} holds, otherwise `null`. */
export const asRecord = (value: unknown): Record<string, unknown> | null =>
  isRecord(value) ? value : null;

/** `value` when it is a non-empty string, otherwise `null`. */
export const asNonEmptyString = (value: unknown): string | null =>
  typeof value === "string" && value !== "" ? value : null;
