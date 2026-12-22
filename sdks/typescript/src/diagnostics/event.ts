/**
 * The diagnostic event envelope — `docs/spec/diagnostics/v1/diagnostics.md`.
 *
 * Pure and total: no clock, no entropy, no I/O, and never throws. The caller supplies
 * `ts` and `correlationId`; this module only ever validates and encodes them.
 *
 * The envelope is CLOSED where the hello frame is open. `contract-version.md` §5 requires
 * unknown members be ignored; §5 here requires they be rejected. That inversion is the
 * redaction guarantee — an open envelope has unlimited places to put a secret.
 *
 * "Never throws" extends to a hostile input: a getter on the caller's own object that
 * throws, or that returns a different value on a second read, must not propagate out of
 * or destabilize this function. Every object this module reads from the caller —
 * the top-level event, `fields`, and `error` — is snapshotted into a plain object with
 * {@link snapshot} before any member of it is inspected twice, so a throwing accessor is
 * caught once, at the copy, and reported as the object being malformed rather than
 * escaping as an exception.
 */

/** @moduleStability frozen */

export { encodeDiagnostic, isDiagnosticEvent, meetsLevel, parseDiagnostic } from "./event/codec.js";
export {
  DIAGNOSTIC_CORRELATION_ID_PATTERN,
  DIAGNOSTIC_FIELD_KEY_PATTERN,
  DIAGNOSTIC_KINDS,
  DIAGNOSTIC_LEVELS,
  DIAGNOSTIC_MAX_FIELDS,
  DIAGNOSTIC_NAME_PATTERN,
  DIAGNOSTIC_TS_PATTERN,
  type DiagnosticEncodeReason,
  type DiagnosticError,
  type DiagnosticEvent,
  type DiagnosticKind,
  type DiagnosticLevel,
  type DiagnosticParseReason,
  type EncodeResult,
  type ParseResult,
} from "./event/envelope.js";
