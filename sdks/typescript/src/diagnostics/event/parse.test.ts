/** Parsing a line back, comparing levels and recognizing an event. */

import { describe, expect, test } from "bun:test";
import { BASE, line, parseRejection } from "../../test-support/diagnostic-events.js";
import {
  type DiagnosticLevel,
  encodeDiagnostic,
  isDiagnosticEvent,
  meetsLevel,
  parseDiagnostic,
} from "../event.js";

describe("parseDiagnostic", () => {
  test("round-trips the canonical line", () => {
    const encoded = line(encodeDiagnostic({ ...BASE, fields: { items: 42 } }));
    const parsed = parseDiagnostic(encoded);
    if (!parsed.ok) throw new Error(`expected ok, got ${parsed.reason}`);
    // `nimbus` is wire framing, not event data, so it is absent from the parsed event —
    // which is what makes encode(parse(line)) === line hold.
    expect(parsed.event).toEqual({ ...BASE, fields: { items: 42 } });
    expect(line(encodeDiagnostic(parsed.event))).toBe(encoded);
  });

  test("round-trips boolean field values off the wire", () => {
    const encoded = line(encodeDiagnostic({ ...BASE, fields: { cached: true, retried: false } }));
    const parsed = parseDiagnostic(encoded);
    if (!parsed.ok) throw new Error(`expected ok, got ${parsed.reason}`);
    expect(parsed.event.fields).toEqual({ cached: true, retried: false });
    expect(line(encodeDiagnostic(parsed.event))).toBe(encoded);
  });

  test("rejects a line that is not JSON", () => {
    expect(parseRejection(parseDiagnostic("not json")).reason).toBe("not-json");
  });

  test("rejects valid JSON that is not an object, before checking the discriminator", () => {
    // §5.1 places not-object between not-json and wrong-message. Each of these parses as
    // JSON but is not a JSON object, so none of them can reach the discriminator check.
    for (const notObject of ['"42"', "null", "[1,2]", "42", "true"]) {
      expect(parseRejection(parseDiagnostic(notObject)).reason).toBe("not-object");
    }
  });

  test("rejects a line whose discriminator is wrong or missing", () => {
    expect(
      parseRejection(parseDiagnostic('{"nimbus":"hello","contractVersions":["1"]}')).reason,
    ).toBe("wrong-message");
    expect(parseRejection(parseDiagnostic("{}")).reason).toBe("wrong-message");
  });

  test("rejects an unknown member on the wire", () => {
    const bad =
      '{"nimbus":"diag","ts":"2026-08-01T12:00:00.000Z","level":"info","extensionId":"a","event":"b","message":"leak"}';
    expect(parseRejection(parseDiagnostic(bad))).toEqual({
      reason: "unknown-member",
      path: "/message",
    });
  });

  test("reports wrong-message over unknown-member when an input has both faults", () => {
    // §5.1 requires wrong-message to be reachable before unknown-member: an input that is
    // both a wrong message and carries an unknown member must report wrong-message.
    expect(parseRejection(parseDiagnostic('{"nimbus":"hello","message":"leak"}')).reason).toBe(
      "wrong-message",
    );
  });
});

describe("meetsLevel", () => {
  test("is true at or above the threshold", () => {
    expect(meetsLevel("warn", "info")).toBe(true);
    expect(meetsLevel("info", "info")).toBe(true);
    expect(meetsLevel("debug", "info")).toBe(false);
    expect(meetsLevel("error", "debug")).toBe(true);
  });

  test("answers false for an unpublished level in either position", () => {
    // Types are erased at runtime and this is a published export. Without the explicit
    // guard TypeScript answers false by accident (indexOf → -1) and Python raises
    // (ValueError) — the same call behaving two different ways.
    const bogus = "trace" as unknown as DiagnosticLevel;
    expect(meetsLevel(bogus, "info")).toBe(false);
    expect(meetsLevel("error", bogus)).toBe(false);
    expect(meetsLevel(bogus, bogus)).toBe(false);
  });
});

describe("isDiagnosticEvent", () => {
  test("agrees with encodeDiagnostic on every input", () => {
    for (const value of [BASE, { ...BASE, fields: { a: 1 } }, {}, null, { ...BASE, x: 1 }]) {
      expect(isDiagnosticEvent(value)).toBe(encodeDiagnostic(value).ok);
    }
  });
});
