/**
 * Checking a value against the envelope, member by member, without ever throwing.
 *
 * @moduleStability frozen
 */

import { snapshot } from "../../internal/snapshot.js";
import {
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
  type EncodeResult,
} from "./envelope.js";

/** The member order of the canonical line. Also the closed set of accepted members. */
const MEMBER_ORDER = [
  "ts",
  "level",
  "extensionId",
  "event",
  "kind",
  "correlationId",
  "fields",
  "error",
] as const;

const KNOWN_MEMBERS: ReadonlySet<string> = new Set(MEMBER_ORDER);

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const no = (reason: DiagnosticEncodeReason, path: string): EncodeResult => ({
  ok: false,
  reason,
  path,
});

/*
 * `snapshot` — shared with `emitter.ts`, from `internal/snapshot.ts` — copies a record's
 * own enumerable properties into a null-prototype object, reading each value exactly once,
 * and returns `null` if any read throws. A getter that throws (or one that would return a
 * different value on a second read) makes the source indistinguishable from a malformed
 * object, so each of this module's three call sites converts `null` into whatever "not a
 * JSON object at this position" reason applies at its own layer, rather than letting the
 * exception itself escape `encodeDiagnostic`.
 *
 * **The copy has a null prototype, and that is load-bearing — not a hardening habit.**
 * `JSON.parse` produces `__proto__` as an ordinary own data property, so it is reachable
 * from the wire on every one of this module's three snapshot call sites. Copying into a
 * `{}` literal instead would route `copy["__proto__"] = …` through the `__proto__`
 * accessor `Object.prototype` defines: a primitive value is silently discarded and an
 * object value silently becomes the copy's prototype. Either way the key vanishes from
 * `Object.keys(copy)` and is never validated — so the member that §5 requires be
 * REJECTED is instead accepted by omission, at all three layers at once:
 * `/__proto__` should be `unknown-member`, `/error/__proto__` should be `invalid-error`,
 * and `/fields/__proto__` should be `invalid-field-key` (§5's table: a key that does not
 * match `^[a-z][a-z0-9]*$`, which `__proto__` does not).
 *
 * That is a cross-binding divergence of exactly the kind this file exists to prevent:
 * Python and Go see `__proto__` as an unremarkable string key and reject it, and only
 * JavaScript has an accessor sitting on the default prototype waiting to swallow it.
 * `Object.create(null)` has no such accessor, so the key lands as an own property and
 * flows into the same validation every other member gets.
 *
 * Nothing null-prototyped escapes this module: every success arm rebuilds its result as
 * a fresh object literal (`validatedEvent`, `validateError`'s `{ code }`,
 * `validateFields`' `validated`), so the null prototype is confined to the inert copy
 * that validation reads from.
 */

/**
 * RFC 6901 §3 token-escaping for a JSON Pointer segment: `~` becomes `~0` and `/` becomes
 * `~1`, `~` first so the `~0` it introduces is never re-escaped by the second pass. Applied
 * uniformly to every caller-controlled key that lands in a `path` — a member literally
 * named `a/b` must render as `/a~1b`, never `/a/b`, which reads as a nested member that was
 * never sent. Field keys can't themselves contain either character once validated, but the
 * escaping runs before that validation succeeds or fails, so it applies here too rather than
 * being reasoned about per call site.
 */
const escapePointerToken = (token: string): string =>
  token.replaceAll("~", "~0").replaceAll("/", "~1");

/**
 * Orders two `fields` keys by code point, which is what §4's key-ordering rule requires
 * and what Python's `sorted()` does — so both bindings emit the same line.
 *
 * **Do not replace this with `String.localeCompare`**, however insistently a linter asks
 * for it. `localeCompare` is locale-dependent, and a locale-dependent comparison is the
 * exact failure [`predicates/v1` §3.1](../../../../docs/spec/predicates/v1/README.md)
 * documents for case folding: under a Turkish locale the same two keys can order
 * differently, and the two bindings would then disagree on the bytes for an input the
 * corpus happens not to cover. `<` and `>` on strings compare UTF-16 code units, which
 * over this member's `[a-z0-9]` alphabet is exactly code-point order.
 *
 * It exists as a named function rather than an inline arrow only so the reasoning above
 * has somewhere to live; passing no comparator at all would sort identically today.
 */
export const byCodePoint = (a: string, b: string): number => {
  if (a < b) return -1;
  return a > b ? 1 : 0;
};

/**
 * True for a JSON number whose VALUE is an integer, whatever its host type.
 *
 * `1.0` and `1` are the same JSON value, so both are accepted — a binding that rejects
 * integral floats disagrees with one that cannot tell them apart, which is exactly the
 * JavaScript/Python split. `Number.isSafeInteger` also excludes NaN, both infinities,
 * and anything past 2^53-1 where a float can no longer represent every integer.
 */
const isEncodableInteger = (value: number): boolean => Number.isSafeInteger(value);

/** Narrows a string to a published level without a cast — `.includes` alone doesn't. */
const isDiagnosticLevelValue = (value: string): value is DiagnosticLevel =>
  (DIAGNOSTIC_LEVELS as readonly string[]).includes(value);

/** Narrows an arbitrary value to a published kind without a cast. */
const isDiagnosticKindValue = (value: unknown): value is DiagnosticKind =>
  (DIAGNOSTIC_KINDS as readonly unknown[]).includes(value);

/**
 * Reasons a value can fail *validation* — every {@link DiagnosticEncodeReason} except
 * `line-too-long`, which can only be known after serialization (it measures the encoded
 * line's UTF-8 byte length) and so belongs to {@link encodeDiagnostic} alone. Excluding it
 * here is a compiler-checked version of §5.1's statement that `line-too-long` is
 * encode-only: {@link validateDiagnosticEvent} cannot construct one.
 */
type ValidationReason = Exclude<DiagnosticEncodeReason, "line-too-long">;

type ValidationFailure = { readonly reason: ValidationReason; readonly path: string };

const fail = (reason: ValidationReason, path: string): ValidationFailure => ({ reason, path });

type FieldsValidation =
  | { readonly ok: true; readonly fields: Record<string, number | boolean> }
  | { readonly ok: false; readonly failure: ValidationFailure };

/**
 * Checked in the §5 order: `invalid-fields`, then `invalid-field-key` and
 * `invalid-field-value` as two SEPARATE passes over the whole object — every key is
 * checked against the pattern first, over every member, before any value is checked at
 * all — and only once every key and every value has passed is the count checked as
 * `too-many-fields`. `{"a":"bad","B":1}` must report `invalid-field-key` at `/fields/B`,
 * never `invalid-field-value` at `/fields/a`, even though `a`'s value is scanned first in
 * insertion order: a single interleaved key-then-value-per-key pass is the shape one
 * binding reaches for and another does not, and the two would disagree on exactly this
 * input. The two-pass shape is the one every binding can implement identically.
 */
const validateFields = (fieldsRaw: unknown): FieldsValidation => {
  if (!isRecord(fieldsRaw)) return { ok: false, failure: fail("invalid-fields", "/fields") };
  const fields = snapshot(fieldsRaw);
  if (fields === null) return { ok: false, failure: fail("invalid-fields", "/fields") };

  const keys = Object.keys(fields);
  for (const key of keys) {
    if (!DIAGNOSTIC_FIELD_KEY_PATTERN.test(key)) {
      return {
        ok: false,
        failure: fail("invalid-field-key", `/fields/${escapePointerToken(key)}`),
      };
    }
  }
  const validated: Record<string, number | boolean> = {};
  for (const key of keys) {
    const value = fields[key];
    if (typeof value === "boolean") {
      validated[key] = value;
      continue;
    }
    if (typeof value !== "number" || !isEncodableInteger(value)) {
      return {
        ok: false,
        failure: fail("invalid-field-value", `/fields/${escapePointerToken(key)}`),
      };
    }
    validated[key] = value;
  }
  if (keys.length > DIAGNOSTIC_MAX_FIELDS) {
    return { ok: false, failure: fail("too-many-fields", "/fields") };
  }
  return { ok: true, fields: validated };
};

type ErrorValidation =
  | { readonly ok: true; readonly error: DiagnosticError }
  | { readonly ok: false; readonly failure: ValidationFailure };

const validateError = (errorRaw: unknown): ErrorValidation => {
  if (!isRecord(errorRaw)) return { ok: false, failure: fail("invalid-error", "/error") };
  const error = snapshot(errorRaw);
  if (error === null) return { ok: false, failure: fail("invalid-error", "/error") };

  for (const key of Object.keys(error)) {
    if (key !== "code" && key !== "retriable") {
      return { ok: false, failure: fail("invalid-error", `/error/${escapePointerToken(key)}`) };
    }
  }
  const { code, retriable } = error;
  if (typeof code !== "string" || !DIAGNOSTIC_NAME_PATTERN.test(code)) {
    return { ok: false, failure: fail("invalid-error", "/error/code") };
  }
  if (retriable !== undefined && typeof retriable !== "boolean") {
    return { ok: false, failure: fail("invalid-error", "/error/retriable") };
  }
  const validated: DiagnosticError = { code };
  if (retriable !== undefined) validated.retriable = retriable;
  return { ok: true, error: validated };
};

type ValidationResult =
  | { readonly ok: true; readonly event: DiagnosticEvent }
  | { readonly ok: false; readonly failure: ValidationFailure };

/**
 * §5's closedness check, which runs before any value check: an unknown member is a leak,
 * and reporting it ahead of a value problem is what §5's reason order requires. Returns
 * `null` when every member is one this document names.
 */
const validateClosedness = (source: Record<string, unknown>): ValidationFailure | null => {
  for (const key of Object.keys(source)) {
    if (!KNOWN_MEMBERS.has(key)) return fail("unknown-member", `/${escapePointerToken(key)}`);
  }
  return null;
};

/** The four members every event carries, narrowed to their published types. */
interface RequiredMembers {
  readonly ts: string;
  readonly level: DiagnosticLevel;
  readonly extensionId: string;
  readonly event: string;
}

type RequiredValidation =
  | { readonly ok: true; readonly members: RequiredMembers }
  | { readonly ok: false; readonly failure: ValidationFailure };

/**
 * `ts`, `level`, `extensionId`, `event` — checked in exactly that order, because §5 fixes
 * the reason order and an event can be wrong in more than one way at once.
 */
const validateRequiredMembers = (source: Record<string, unknown>): RequiredValidation => {
  const { ts, level, extensionId, event: name } = source;
  if (typeof ts !== "string" || !DIAGNOSTIC_TS_PATTERN.test(ts)) {
    return { ok: false, failure: fail("invalid-ts", "/ts") };
  }
  if (typeof level !== "string" || !isDiagnosticLevelValue(level)) {
    return { ok: false, failure: fail("invalid-level", "/level") };
  }
  if (typeof extensionId !== "string" || extensionId === "") {
    return { ok: false, failure: fail("invalid-extension-id", "/extensionId") };
  }
  if (typeof name !== "string" || !DIAGNOSTIC_NAME_PATTERN.test(name)) {
    return { ok: false, failure: fail("invalid-event", "/event") };
  }
  return { ok: true, members: { ts, level, extensionId, event: name } };
};

/** The two optional members whose values are scalars rather than nested objects. */
interface OptionalScalars {
  readonly kind?: DiagnosticKind;
  readonly correlationId?: string;
}

type OptionalScalarValidation =
  | { readonly ok: true; readonly members: OptionalScalars }
  | { readonly ok: false; readonly failure: ValidationFailure };

/** `kind` then `correlationId`, continuing §5's order after the required four. */
const validateOptionalScalars = (source: Record<string, unknown>): OptionalScalarValidation => {
  const { kind, correlationId } = source;
  if (kind !== undefined && !isDiagnosticKindValue(kind)) {
    return { ok: false, failure: fail("invalid-kind", "/kind") };
  }
  if (
    correlationId !== undefined &&
    (typeof correlationId !== "string" || !DIAGNOSTIC_CORRELATION_ID_PATTERN.test(correlationId))
  ) {
    return { ok: false, failure: fail("invalid-correlation-id", "/correlationId") };
  }
  const members: { kind?: DiagnosticKind; correlationId?: string } = {};
  if (kind !== undefined) members.kind = kind;
  if (correlationId !== undefined) members.correlationId = correlationId;
  return { ok: true, members };
};

/** The two optional members whose values are nested objects, each with its own validator. */
interface OptionalObjects {
  readonly fields?: Record<string, number | boolean>;
  readonly error?: DiagnosticError;
}

type OptionalObjectValidation =
  | { readonly ok: true; readonly members: OptionalObjects }
  | { readonly ok: false; readonly failure: ValidationFailure };

/**
 * `fields` then `error`, the last two rows of §5's order. Each is absent-or-valid: an
 * absent member is never reported, and a present one is delegated whole to
 * {@link validateFields} / {@link validateError}, whose own internal check order §5 fixes
 * separately.
 */
const validateOptionalObjects = (source: Record<string, unknown>): OptionalObjectValidation => {
  const members: { fields?: Record<string, number | boolean>; error?: DiagnosticError } = {};
  const fieldsRaw = source["fields"];
  if (fieldsRaw !== undefined) {
    const validated = validateFields(fieldsRaw);
    if (!validated.ok) return validated;
    members.fields = validated.fields;
  }
  const errorRaw = source["error"];
  if (errorRaw !== undefined) {
    const validated = validateError(errorRaw);
    if (!validated.ok) return validated;
    members.error = validated.error;
  }
  return { ok: true, members };
};

/**
 * Validation only — no serialization. The one place §5's member checks live; both
 * directions this module offers delegate to it rather than duplicating it:
 * {@link encodeDiagnostic} serializes its success arm and additionally enforces
 * `line-too-long`, and {@link parseDiagnostic} needs nothing beyond this, because a line
 * that has already been decoded was necessarily delivered by a reader bounded at
 * `IPC_MAX_LINE_BYTES` — there is nothing left to serialize and no line-length check to
 * make on the parse side.
 *
 * The four helpers above are called in §5's reason order and nothing else may reorder
 * them: closedness, the required four, the optional scalars, the optional objects. The
 * split is presentational — each helper is one contiguous run of the same table this
 * function used to inline — and the sequence of checks a given input meets is unchanged.
 */
export const validateDiagnosticEvent = (eventInput: unknown): ValidationResult => {
  if (!isRecord(eventInput)) return { ok: false, failure: fail("not-object", "") };

  // The top-level snapshot is what makes a throwing getter unobservable: every read
  // below this point is against the plain copy, never against the caller's own object,
  // so an accessor can throw or misbehave at most once and never mid-validation. It is
  // also what lets the helpers below each read from `event` independently — the copy is
  // inert, so four reads of it cost what one read of the caller's object would risk.
  const event = snapshot(eventInput);
  if (event === null) return { ok: false, failure: fail("not-object", "") };

  const unknownMember = validateClosedness(event);
  if (unknownMember !== null) return { ok: false, failure: unknownMember };

  const required = validateRequiredMembers(event);
  if (!required.ok) return required;
  const scalars = validateOptionalScalars(event);
  if (!scalars.ok) return scalars;
  const objects = validateOptionalObjects(event);
  if (!objects.ok) return objects;

  const { ts, level, extensionId, event: name } = required.members;
  const { kind, correlationId } = scalars.members;
  const { fields, error } = objects.members;

  const validatedEvent: DiagnosticEvent = { ts, level, extensionId, event: name };
  if (kind !== undefined) validatedEvent.kind = kind;
  if (correlationId !== undefined) validatedEvent.correlationId = correlationId;
  if (fields !== undefined) validatedEvent.fields = fields;
  if (error !== undefined) validatedEvent.error = error;

  return { ok: true, event: validatedEvent };
};
