/**
 * One event to and from its line, and the level comparison.
 *
 * @moduleStability frozen
 */

import { isRecord } from "../../internal/narrow.js";
import { IPC_MAX_LINE_BYTES } from "../../ipc/ndjson-line-reader.js";
import {
  DIAGNOSTIC_LEVELS,
  type DiagnosticEvent,
  type DiagnosticLevel,
  type EncodeResult,
  type ParseResult,
} from "./envelope.js";
import { byCodePoint, no, validateDiagnosticEvent } from "./validate.js";

export function encodeDiagnostic(eventInput: unknown): EncodeResult {
  const validated = validateDiagnosticEvent(eventInput);
  if (!validated.ok) {
    return { ok: false, reason: validated.failure.reason, path: validated.failure.path };
  }
  const {
    ts,
    level,
    extensionId,
    event: name,
    kind,
    correlationId,
    fields,
    error,
  } = validated.event;

  const wire: Record<string, unknown> = { nimbus: "diag" };
  wire["ts"] = ts;
  wire["level"] = level;
  wire["extensionId"] = extensionId;
  wire["event"] = name;
  if (kind !== undefined) wire["kind"] = kind;
  if (correlationId !== undefined) wire["correlationId"] = correlationId;
  if (fields !== undefined) {
    // Key order is normative, so `fields` is rebuilt sorted rather than passed through:
    // insertion order is the caller's, and two callers must not produce two lines.
    const sortedEntries = Object.keys(fields)
      .sort(byCodePoint)
      .map((k): [string, unknown] => [k, fields[k]]);
    wire["fields"] = Object.fromEntries(sortedEntries);
  }
  if (error !== undefined) {
    wire["error"] = error;
  }

  const line = JSON.stringify(wire);
  if (new TextEncoder().encode(line).length > IPC_MAX_LINE_BYTES) return no("line-too-long", "");
  return { ok: true, line };
}

/**
 * The gateway's direction: one decoded line in, an event or a refusal out.
 *
 * `nimbus` is stripped from the returned event. It is wire framing rather than event
 * data, and stripping it is what makes `encodeDiagnostic(parseDiagnostic(l).event)`
 * reproduce `l` exactly.
 *
 * Reason order follows §5.1: `not-json`, then `not-object`, then `wrong-message`, then
 * §5's fourteen-row table starting at `unknown-member` — the last of these delegated to
 * {@link validateDiagnosticEvent}, the same member-validation core `encodeDiagnostic`
 * itself calls, so the two directions cannot drift apart on what a valid event is.
 *
 * **This function never reports `line-too-long`** — `DiagnosticParseReason` is
 * `Exclude<DiagnosticEncodeReason, "line-too-long"> | "not-json" | "wrong-message"`,
 * so the type itself cannot carry it; this is the parse-side mirror of how
 * {@link ValidationReason} already excludes it for {@link validateDiagnosticEvent}.
 * `line-too-long` measures a serialized line's UTF-8 byte length, and this function
 * only validates — it never re-serializes what it just parsed. That is also a deliberate
 * behavioural choice, not an oversight: a line that reached this function was already
 * delivered by a reader bounded at `IPC_MAX_LINE_BYTES` (`wire/v1/framing.md` §6), so
 * "too long to have arrived at all" is a transport concern already enforced upstream, and
 * "too long to emit" does not apply to a value that was never re-encoded. See
 * `docs/spec/diagnostics/v1/diagnostics.md` §5.1, which records this as encode-only.
 */
export function parseDiagnostic(line: string): ParseResult {
  let decoded: unknown;
  try {
    decoded = JSON.parse(line);
  } catch {
    return { ok: false, reason: "not-json", path: "" };
  }
  if (!isRecord(decoded)) return { ok: false, reason: "not-object", path: "" };
  if (decoded["nimbus"] !== "diag") return { ok: false, reason: "wrong-message", path: "/nimbus" };

  const { nimbus: _discriminator, ...rest } = decoded;
  const validated = validateDiagnosticEvent(rest);
  if (!validated.ok) {
    return { ok: false, reason: validated.failure.reason, path: validated.failure.path };
  }
  return { ok: true, event: validated.event };
}

/** Whether a value is an encodable diagnostic event. Total; never throws. */
export function isDiagnosticEvent(value: unknown): value is DiagnosticEvent {
  return encodeDiagnostic(value).ok;
}

/**
 * Whether `level` is at or above `threshold` in the published order — a host filtering
 * at `threshold` keeps the event. Defined on `DIAGNOSTIC_LEVELS`' index rather than a
 * hard-coded number, so `scripts/diagnostics-guard.test.ts`, which holds that list to the
 * published level data, protects the order too.
 *
 * **Total: an argument that is not a published level answers `false`.** The types say
 * both arguments are levels, but the types are erased at runtime and this is a published
 * export — a JavaScript caller, or data crossing a boundary, reaches it untyped.
 *
 * The explicit guard is what keeps the two bindings honest. Left implicit, TypeScript's
 * `indexOf` returns `-1` and answers `false` by accident, while Python's `.index()`
 * raises `ValueError` — the same call, one silent answer and one crash. Neither language
 * may rely on its own default here.
 */
export function meetsLevel(level: DiagnosticLevel, threshold: DiagnosticLevel): boolean {
  const at = DIAGNOSTIC_LEVELS.indexOf(level);
  const floor = DIAGNOSTIC_LEVELS.indexOf(threshold);
  if (at < 0 || floor < 0) return false;
  return at >= floor;
}
