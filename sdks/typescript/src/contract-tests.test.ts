import { describe, expect, test } from "bun:test";

import type { AuditLogger } from "./audit-logger.js";
import { base } from "./contract-tests/permissions-rules.test.js";
import {
  assertV1AuditLoggerShape,
  assertV1HitlRequestGuard,
  ExtensionContractError,
  MANIFEST_RULES,
  runContractTests,
  validateManifest,
} from "./contract-tests.js";
import type { ExtensionManifest } from "./types.js";

describe("runContractTests", () => {
  test("accepts a minimal valid manifest", async () => {
    await expect(runContractTests(base())).resolves.toBeUndefined();
  });

  test("rejects invalid permission", async () => {
    const m = base();
    m.permissions = ["read", "admin"] as ExtensionManifest["permissions"];
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });
});

describe("runContractTests — v1 additions", () => {
  test("v1 contract passes against a minimal extension manifest", async () => {
    await expect(
      runContractTests({
        id: "ext.v1-smoke",
        displayName: "V1 Smoke",
        version: "0.1.0",
        description: "Smoke test extension",
        author: "Nimbus",
        entrypoint: "index.ts",
        runtime: "bun",
        permissions: [],
        hitlRequired: [],
        minNimbusVersion: "0.1.0",
      }),
    ).resolves.toBeUndefined();
  });
});

// `runContractTests` hands these two the SDK's own logger and `isHitlRequest`, which work,
// so the arms that fail are reachable only through a stand-in that does not.
describe("the v1 self-checks", () => {
  const thrownBy = (fn: () => void): Error => {
    try {
      fn();
    } catch (e) {
      expect(e).toBeInstanceOf(ExtensionContractError);
      return e as Error;
    }
    throw new Error("expected the self-check to throw");
  };

  test("pass against a promise-returning logger and the SDK's own guard", () => {
    const logger: AuditLogger = { log: async () => {} };
    expect(() => assertV1AuditLoggerShape(logger, "demo.ext")).not.toThrow();
    expect(() => assertV1HitlRequestGuard()).not.toThrow();
  });

  test("a logger whose log returns no promise fails, naming the extension", () => {
    const logger = { log: () => ({ done: true }) } as unknown as AuditLogger;
    expect(thrownBy(() => assertV1AuditLoggerShape(logger, "demo.ext")).message).toBe(
      "AuditLogger.log must return a Promise (extension demo.ext)",
    );
  });

  // The guard is probed in a fixed order — accept a valid request, reject `{}`, reject an
  // empty `actionId` — so each broken stand-in below is reported by the first probe it
  // gets wrong, and by that probe alone.
  test("a guard that rejects everything fails on the valid request", () => {
    expect(thrownBy(() => assertV1HitlRequestGuard(() => false)).message).toBe(
      "isHitlRequest must accept a valid HitlRequest",
    );
  });

  test("a guard that accepts everything fails on the empty object", () => {
    expect(thrownBy(() => assertV1HitlRequestGuard(() => true)).message).toBe(
      "isHitlRequest must reject an empty object",
    );
  });

  // This stand-in refuses an empty `summary` and lets an empty `actionId` through, so it
  // fails the third probe only if that probe's `actionId` — and only its `actionId` — is
  // the empty member.
  test("a guard that lets an empty actionId through fails on the empty actionId", () => {
    const blindToActionId = (value: unknown): boolean => {
      if (typeof value !== "object" || value === null) return false;
      const { actionId, summary } = value as Record<string, unknown>;
      return typeof actionId === "string" && typeof summary === "string" && summary !== "";
    };
    expect(thrownBy(() => assertV1HitlRequestGuard(blindToActionId)).message).toBe(
      "isHitlRequest must reject empty actionId",
    );
  });
});

describe("runContractTests — missing required fields", () => {
  test("rejects manifest with empty id", async () => {
    const m = base();
    m.id = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with empty displayName", async () => {
    const m = base();
    m.displayName = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with empty version", async () => {
    const m = base();
    m.version = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with empty description", async () => {
    const m = base();
    m.description = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with empty author", async () => {
    const m = base();
    m.author = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with empty entrypoint", async () => {
    const m = base();
    m.entrypoint = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });
});

describe("runContractTests — runtime validation", () => {
  test("rejects manifest with unsupported runtime", async () => {
    const m = base();
    m.runtime = "deno" as ExtensionManifest["runtime"];
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });
});

describe("runContractTests — permissions validation", () => {
  test("rejects manifest when permissions is not an array", async () => {
    const m = base();
    m.permissions = "read" as unknown as ExtensionManifest["permissions"];
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });
});

describe("runContractTests — hitlRequired validation", () => {
  test("rejects manifest when hitlRequired is not an array", async () => {
    const m = base();
    m.hitlRequired = "write" as unknown as ExtensionManifest["hitlRequired"];
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with invalid hitlRequired entry", async () => {
    const m = base();
    m.hitlRequired = ["admin"] as unknown as ExtensionManifest["hitlRequired"];
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });
});

describe("runContractTests — minNimbusVersion validation", () => {
  test("rejects manifest with empty minNimbusVersion", async () => {
    const m = base();
    m.minNimbusVersion = "";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });

  test("rejects manifest with non-semver minNimbusVersion", async () => {
    const m = base();
    m.minNimbusVersion = "latest";
    await expect(runContractTests(m)).rejects.toBeInstanceOf(ExtensionContractError);
  });
});

describe("validateManifest", () => {
  test("returns no violations for a valid manifest", () => {
    expect(validateManifest(base())).toEqual([]);
  });

  test("attributes each bad permission entry to its own index", () => {
    const m = { ...base(), permissions: ["read", "admin", "execute"] };
    expect(validateManifest(m)).toEqual([
      {
        rule: "manifest.permissions.entry",
        path: "/permissions/1",
        message: "invalid manifest.permissions entry: admin",
      },
      {
        rule: "manifest.permissions.entry",
        path: "/permissions/2",
        message: "invalid manifest.permissions entry: execute",
      },
    ]);
  });

  test("accumulates violations across fields rather than stopping at the first", () => {
    const rules = validateManifest({ runtime: "deno", permissions: "read" }).map((v) => v.rule);
    expect(rules).toEqual([
      "manifest.id.required",
      "manifest.displayName.required",
      "manifest.version.required",
      "manifest.description.required",
      "manifest.author.required",
      "manifest.entrypoint.required",
      "manifest.runtime.enum",
      "manifest.permissions.type",
      "manifest.hitlRequired.type",
      "manifest.minNimbusVersion.required",
    ]);
  });

  test("a superseding rule suppresses the rule it supersedes", () => {
    const pairs: ReadonlyArray<readonly [string, string]> = [
      ["manifest.permissions.type", "manifest.permissions.entry"],
      ["manifest.hitlRequired.type", "manifest.hitlRequired.entry"],
      ["manifest.minNimbusVersion.required", "manifest.minNimbusVersion.semver"],
    ];
    const rules = validateManifest({}).map((v) => v.rule);
    for (const [coarse, fine] of pairs) {
      expect(
        rules.includes(coarse) && rules.includes(fine),
        `${coarse} and ${fine} both fired`,
      ).toBe(false);
    }
  });

  test("rejects a minNimbusVersion written in non-ASCII digits", () => {
    const m = { ...base(), minNimbusVersion: "\u0661.\u0662.\u0663" };
    expect(validateManifest(m).map((v) => v.rule)).toEqual(["manifest.minNimbusVersion.semver"]);
  });

  test("treats U+0085 NEL as blank, though JavaScript's trim does not", () => {
    const m = { ...base(), id: "\u0085" };
    expect(validateManifest(m).map((v) => v.rule)).toEqual(["manifest.id.required"]);
  });

  test("does not treat U+200B as blank — it is not White_Space", () => {
    const m = { ...base(), id: "\u200b" };
    expect(validateManifest(m)).toEqual([]);
  });

  test("reports every required field when handed a non-object", () => {
    expect(validateManifest(null).map((v) => v.rule)).toContain("manifest.id.required");
  });

  // The semver check runs on the TRIMMED value, and the trim is `trimBlank`'s scan over the
  // `\p{White_Space}` + U+FEFF set — not `String.prototype.trim`, whose set is narrower.
  // U+0085 NEL is the character that separates the two: `isNonBlankString` already treats it
  // as blank (the NEL test above), so a version field padded with one has to reach the semver
  // rule stripped, or the two halves of the same rule disagree about what "blank" means.
  // `"\u00a0\u0085 1.2.3 \u00a0".trim()` is `"\u0085 1.2.3"` — leading NEL intact, still not
  // semver — so this fails against a `.trim()` substitution as well as against no trim at all.
  test("strips surrounding White_Space before the semver check, beyond what trim() removes", () => {
    const m = { ...base(), minNimbusVersion: "\u00a0\u0085 1.2.3 \u00a0" };
    expect(validateManifest(m)).toEqual([]);
  });

  // The blank trim used to be `/^BLANK+|BLANK+$/g`, whose second alternative is unanchored
  // at the start: on an interior blank run the engine consumed it at every position and gave
  // it back a character at a time looking for `$`. That is quadratic — 64k spaces took ~3.7s,
  // on a field that arrives from a third-party manifest. The bound is deliberately loose;
  // the point is the difference between linear and quadratic, not a benchmark. The old form
  // needed minutes at this size, the scan needs under a millisecond.
  test("trims an interior blank run in linear time", () => {
    // minNimbusVersion is the only field that reaches the trim. The run must be *interior*
    // — leading and trailing blanks are cheap even in the old form; the quadratic case is a
    // long run with non-blanks on both sides of it.
    // 128k, not more: the old form needs ~12s at this size against a 2s bound, so the
    // regression is caught decisively while a reintroduction fails fast instead of hanging
    // CI for minutes. The scan does it in well under a millisecond.
    const m = { ...base(), minNimbusVersion: `1.0.0${" ".repeat(128_000)}x` };
    const started = performance.now();
    expect(validateManifest(m)).toEqual([]);
    expect(performance.now() - started).toBeLessThan(2_000);
  });
});

describe("the rule table", () => {
  test("declares twenty-three rules with unique ids", () => {
    const ids = MANIFEST_RULES.map((r) => r.id);
    expect(ids).toHaveLength(23);
    expect(new Set(ids).size).toBe(23);
  });

  test("runContractTests still joins messages in the table's order", async () => {
    const bad = { runtime: "deno" } as unknown as ExtensionManifest;
    const expected = validateManifest(bad)
      .map((v) => v.message)
      .join("; ");
    await expect(runContractTests(bad)).rejects.toThrow(expected);
  });
});

describe("validateManifest — contractVersions", () => {
  test("accepts a manifest that omits the field entirely", () => {
    // Optional in v1: the field is additive, so every manifest written before it stays valid.
    const m = { ...base() };
    expect(validateManifest(m)).toEqual([]);
  });

  test("accepts a well-formed set", () => {
    expect(validateManifest({ ...base(), contractVersions: ["1", "2"] })).toEqual([]);
  });

  test("rejects a non-array, and supersedes the member rules", () => {
    const violations = validateManifest({ ...base(), contractVersions: "1" });
    expect(violations.map((v) => v.rule)).toEqual(["manifest.contractVersions.type"]);
    expect(violations[0]?.path).toBe("/contractVersions");
  });

  test("rejects an empty array", () => {
    const violations = validateManifest({ ...base(), contractVersions: [] });
    expect(violations.map((v) => v.rule)).toEqual(["manifest.contractVersions.nonempty"]);
  });

  test("rejects a member with a leading zero, naming its index", () => {
    const violations = validateManifest({ ...base(), contractVersions: ["1", "01"] });
    expect(violations.map((v) => v.rule)).toEqual(["manifest.contractVersions.entry"]);
    expect(violations[0]?.path).toBe("/contractVersions/1");
  });

  test("rejects a member written in non-ASCII digits", () => {
    const violations = validateManifest({ ...base(), contractVersions: ["١"] });
    expect(violations.map((v) => v.rule)).toEqual(["manifest.contractVersions.entry"]);
  });

  test("rejects a duplicate member, naming the second occurrence", () => {
    const violations = validateManifest({ ...base(), contractVersions: ["1", "1"] });
    expect(violations.map((v) => v.rule)).toEqual(["manifest.contractVersions.entry"]);
    expect(violations[0]?.path).toBe("/contractVersions/1");
  });

  test("reports one violation per offending member — the rule is parameterized", () => {
    const violations = validateManifest({ ...base(), contractVersions: ["01", "1.0"] });
    expect(violations.map((v) => v.path)).toEqual(["/contractVersions/0", "/contractVersions/1"]);
  });

  test("a non-string member is a violation, not a crash", () => {
    const violations = validateManifest({ ...base(), contractVersions: [1, null] });
    expect(violations.map((v) => v.rule)).toEqual([
      "manifest.contractVersions.entry",
      "manifest.contractVersions.entry",
    ]);
  });
});
