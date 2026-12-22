/** Which release a set of surface changes requires. */

import { describe, expect, test } from "bun:test";
import { requiredFor, type SurfaceChange } from "./stability-rules.ts";

const change = (over: Partial<SurfaceChange>): SurfaceChange => ({
  name: "x",
  kind: "added",
  tier: "stable",
  binding: "typescript",
  wasDeprecated: false,
  ...over,
});

describe("requiredFor", () => {
  test("adding is a minor at every tier", () => {
    for (const tier of ["frozen", "stable", "experimental"] as const) {
      expect(requiredFor([change({ kind: "added", tier })]).impact).toBe("minor");
    }
  });

  test("breaking an experimental export is only a minor", () => {
    const r = requiredFor([change({ kind: "removed", tier: "experimental" })]);
    expect(r.impact).toBe("minor");
    expect(r.breaking).toBe(false);
  });

  test("breaking a stable export demands a breaking change", () => {
    const r = requiredFor([change({ kind: "signature", tier: "stable" })]);
    expect(r.impact).toBe("major");
    expect(r.breaking).toBe(true);
    expect(r.needsRfc).toBe(false);
  });

  // An `extended` change is a signature change that only ADDS optional members.
  // RFC-0015 §2 opens "the tier governs what it costs to break something, not what it
  // costs to add", and then charges `feat!:` for an addition anyway when that addition
  // happens to live inside an existing declaration. This is that inconsistency
  // corrected — the same correction, on the same grounds, as the `Export added` /
  // `frozen` cell below.
  test("extending a stable export with an optional member is a minor, not a break", () => {
    const r = requiredFor([change({ kind: "extended", tier: "stable" })]);
    expect(r.impact).toBe("minor");
    expect(r.breaking).toBe(false);
    expect(r.needsRfc).toBe(false);
  });

  test("a frozen export still needs an RFC to be extended", () => {
    // Deliberately NOT exempted. The frozen exemption below covers whole-export
    // additions only, and narrowing this correction to `stable` keeps its blast
    // radius to the cell the evidence actually covers.
    const r = requiredFor([change({ kind: "extended", tier: "frozen" })]);
    expect(r.needsRfc).toBe(true);
  });

  test("an extended experimental export is a minor, like every experimental change", () => {
    const r = requiredFor([change({ kind: "extended", tier: "experimental" })]);
    expect(r.impact).toBe("minor");
    expect(r.breaking).toBe(false);
  });

  // RFC-0017 §4 supersedes RFC-0015's `Export added` / `frozen` cell. The test this
  // replaced asserted the opposite — "additions included" — which is the rule that changed.
  test("adding to a frozen module needs no RFC", () => {
    const r = requiredFor([change({ kind: "added", tier: "frozen" })]);
    expect(r.needsRfc).toBe(false);
    expect(r.impact).toBe("minor");
    expect(r.breaking).toBe(false);
  });

  test("every other frozen surface change still demands an RFC", () => {
    for (const kind of ["removed", "signature", "demoted"] as const) {
      expect(requiredFor([change({ kind, tier: "frozen" })]).needsRfc, kind).toBe(true);
    }
  });

  test("a frozen addition cannot launder a frozen removal in the same diff", () => {
    const r = requiredFor([
      change({ kind: "added", tier: "frozen" }),
      change({ name: "old", kind: "removed", tier: "frozen", wasDeprecated: true }),
    ]);
    expect(r.needsRfc).toBe(true);
  });

  test("demoting a tier is breaking; promoting is not", () => {
    expect(requiredFor([change({ kind: "demoted", tier: "stable" })]).breaking).toBe(true);
    expect(requiredFor([change({ kind: "promoted", tier: "experimental" })]).breaking).toBe(false);
  });

  test("the requirement is the max across every change", () => {
    const r = requiredFor([
      change({ kind: "added", tier: "experimental" }),
      change({ kind: "removed", tier: "frozen", wasDeprecated: true }),
    ]);
    expect(r.impact).toBe("major");
    expect(r.needsRfc).toBe(true);
  });

  test("removing an unmarked stable TypeScript export is reported", () => {
    const r = requiredFor([change({ kind: "removed", tier: "stable", wasDeprecated: false })]);
    expect(r.notices.some((n) => /deprecation window/i.test(n))).toBe(true);
  });

  test("removing a stable Python export notices that the window is uncheckable", () => {
    const r = requiredFor([change({ kind: "removed", tier: "stable", binding: "python" })]);
    expect(r.notices.some((n) => /could not be checked/i.test(n))).toBe(true);
  });

  test("no changes means no requirement", () => {
    expect(requiredFor([]).impact).toBe("none");
  });
});
