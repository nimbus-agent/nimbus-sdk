/** Building a VEVENT. */

import { describe, expect, it } from "bun:test";
import { buildVEvent, parseICalendar } from "./icalendar.js";

// ---------------------------------------------------------------------------
// buildVEvent — Task B2 fixtures
// ---------------------------------------------------------------------------

describe("buildVEvent", () => {
  const NOW = "20260601T000000Z";

  it("round-trips through parseICalendar: fields match", () => {
    const input = {
      uid: "build-1",
      summary: "Team Sync",
      start: "20260601T090000Z",
      end: "20260601T091500Z",
      description: "Weekly check-in",
      location: "Conference Room A",
      attendees: ["alice@example.com", "bob@example.com"],
    } as const;
    const icsOutput = buildVEvent(input, NOW);
    const [parsed] = parseICalendar(icsOutput);

    expect(parsed?.uid).toBe("build-1");
    expect(parsed?.summary).toBe("Team Sync");
    expect(parsed?.start).toBe("20260601T090000Z");
    expect(parsed?.end).toBe("20260601T091500Z");
    expect(parsed?.description).toBe("Weekly check-in");
    expect(parsed?.location).toBe("Conference Room A");
    expect(parsed?.attendees).toEqual(["alice@example.com", "bob@example.com"]);
    expect(parsed?.dtstamp).toBe(NOW);
  });

  it("DTSTAMP equals the injected now", () => {
    const icsOutput = buildVEvent(
      { uid: "ts-1", summary: "Test", start: "20260601T090000Z", end: "20260601T091500Z" },
      NOW,
    );
    const [e] = parseICalendar(icsOutput);
    expect(e?.dtstamp).toBe(NOW);
  });

  it("escapes a comma in SUMMARY and parseICalendar unescapes it back", () => {
    const icsOutput = buildVEvent(
      { uid: "comma-1", summary: "Foo, Bar", start: "20260601T090000Z", end: "20260601T091500Z" },
      NOW,
    );
    // Raw ICS must contain the escape sequence
    expect(icsOutput).toContain("SUMMARY:Foo\\, Bar");
    // Parsed value should be unescaped
    const [e] = parseICalendar(icsOutput);
    expect(e?.summary).toBe("Foo, Bar");
  });

  it("escapes a semicolon in SUMMARY", () => {
    const icsOutput = buildVEvent(
      { uid: "semi-1", summary: "A; B", start: "20260601T090000Z", end: "20260601T091500Z" },
      NOW,
    );
    expect(icsOutput).toContain("SUMMARY:A\\; B");
    const [e] = parseICalendar(icsOutput);
    expect(e?.summary).toBe("A; B");
  });

  it("escapes a backslash in SUMMARY", () => {
    const icsOutput = buildVEvent(
      {
        uid: "bs-build-1",
        summary: "path\\to",
        start: "20260601T090000Z",
        end: "20260601T091500Z",
      },
      NOW,
    );
    expect(icsOutput).toContain("SUMMARY:path\\\\to");
    const [e] = parseICalendar(icsOutput);
    expect(e?.summary).toBe("path\\to");
  });

  it("escapes newlines in DESCRIPTION", () => {
    const icsOutput = buildVEvent(
      {
        uid: "nl-1",
        summary: "NL test",
        start: "20260601T090000Z",
        end: "20260601T091500Z",
        description: "line one\nline two",
      },
      NOW,
    );
    expect(icsOutput).toContain("DESCRIPTION:line one\\nline two");
    const [e] = parseICalendar(icsOutput);
    expect(e?.description).toBe("line one\nline two");
  });

  it("omits optional fields when not provided", () => {
    const icsOutput = buildVEvent(
      { uid: "min-1", summary: "Minimal", start: "20260601T090000Z", end: "20260601T091500Z" },
      NOW,
    );
    expect(icsOutput).not.toContain("DESCRIPTION:");
    expect(icsOutput).not.toContain("LOCATION:");
    expect(icsOutput).not.toContain("ATTENDEE:");
  });

  it("includes required VCALENDAR/VEVENT wrapping with CRLF", () => {
    const icsOutput = buildVEvent(
      { uid: "wrap-1", summary: "Wrap", start: "20260601T090000Z", end: "20260601T091500Z" },
      NOW,
    );
    expect(icsOutput.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(icsOutput).toContain("BEGIN:VEVENT\r\n");
    expect(icsOutput).toContain("END:VEVENT\r\n");
    expect(icsOutput).toContain("END:VCALENDAR\r\n");
    expect(icsOutput).toContain("VERSION:2.0\r\n");
  });

  it("emits attendees with mailto: prefix", () => {
    const icsOutput = buildVEvent(
      {
        uid: "att-1",
        summary: "With Attendees",
        start: "20260601T090000Z",
        end: "20260601T091500Z",
        attendees: ["x@test.com", "y@test.com"],
      },
      NOW,
    );
    expect(icsOutput).toContain("ATTENDEE:mailto:x@test.com\r\n");
    expect(icsOutput).toContain("ATTENDEE:mailto:y@test.com\r\n");
  });

  it("round-trips with empty attendees array", () => {
    const icsOutput = buildVEvent(
      {
        uid: "noatt-1",
        summary: "No Attendees",
        start: "20260601T090000Z",
        end: "20260601T091500Z",
        attendees: [],
      },
      NOW,
    );
    expect(icsOutput).not.toContain("ATTENDEE:");
    const [e] = parseICalendar(icsOutput);
    expect(e?.attendees).toEqual([]);
  });
});
