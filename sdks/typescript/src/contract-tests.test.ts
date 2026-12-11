import { describe, expect, test } from "bun:test";

import type { AuditLogger } from "./audit-logger.js";
import {
  assertNoRowDataTools,
  assertV1AuditLoggerShape,
  assertV1HitlRequestGuard,
  ExtensionContractError,
  findRowDataTools,
  MANIFEST_RULES,
  ROW_DATA_TOOL_SEGMENTS,
  runContractTests,
  validateManifest,
} from "./contract-tests.js";
import type { ExtensionManifest } from "./types.js";

const base = (): ExtensionManifest => ({
  id: "demo.ext",
  displayName: "Demo",
  version: "0.1.0",
  description: "Demo extension",
  author: "nimbus",
  entrypoint: "dist/index.js",
  runtime: "bun",
  permissions: ["read"],
  hitlRequired: [],
  minNimbusVersion: "0.1.0",
});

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

describe("assertNoRowDataTools — Tier-3 no-row-data contract", () => {
  test("accepts a metadata-only warehouse surface", () => {
    expect(() =>
      assertNoRowDataTools([
        { name: "bigquery_list" },
        { name: "bigquery_get" },
        { name: "bigquery_search" },
        { name: "bigquery_list_datasets" },
        { name: "bigquery_get_table_schema" },
        { name: "athena_list_databases" },
        { name: "cloudwatch_list_log_groups" },
        { name: "vertexai_get_model" },
        { name: "great_expectations_list_suites" },
      ]),
    ).not.toThrow();
  });

  test("does NOT false-positive on the 'bigquery' service prefix (single token, not 'query')", () => {
    expect(() => assertNoRowDataTools([{ name: "bigquery_get" }])).not.toThrow();
    // The denylisted segment IS present as its own token, though:
    expect(ROW_DATA_TOOL_SEGMENTS.has("query")).toBe(true);
  });

  test("accepts an empty tool surface", () => {
    expect(() => assertNoRowDataTools([])).not.toThrow();
  });

  test.each([
    "bigquery_run_query",
    "bigquery_get_rows",
    "athena_query_results",
    "dynamodb_scan",
    "bigquery_head",
    "bigquery_preview_rows",
    "warehouse_sample",
    "table_select",
    "cloudwatch_get_log_records",
    "cloudwatch_get_log_events",
    "cloudwatch_filter_log_events",
    "bigquery_export_table",
    "snowflake_download",
    "sheet_get_cell",
  ])("rejects row/cell/result fetcher %p", (name) => {
    expect(() => assertNoRowDataTools([{ name }])).toThrow(ExtensionContractError);
  });

  test("error names every offending tool", () => {
    try {
      assertNoRowDataTools([
        { name: "bigquery_list" },
        { name: "bigquery_run_query" },
        { name: "bigquery_get_rows" },
      ]);
      throw new Error("expected assertNoRowDataTools to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ExtensionContractError);
      const msg = (err as ExtensionContractError).message;
      expect(msg).toContain("bigquery_run_query");
      expect(msg).toContain("bigquery_get_rows");
      expect(msg).not.toContain("bigquery_list (");
    }
  });

  test("ignores blank tool names", () => {
    expect(() => assertNoRowDataTools([{ name: "" }, { name: "   " }])).not.toThrow();
  });

  test("ignores blank names whose blankness JavaScript and Python disagree on", () => {
    // RFC-0003 §3: the contract defines no trimming here, because it does not need to.
    // U+0085 NEL and U+200B ZWSP survive JavaScript's `trim`, reach the split, and still
    // produce no segments — so the skip branch is unobservable and the `trim` call is gone.
    expect(() =>
      assertNoRowDataTools([{ name: "\u0085" }, { name: "\u200B" }, { name: "\uFEFF" }]),
    ).not.toThrow();
    expect(findRowDataTools([{ name: "\u0085" }, { name: "\u200B" }])).toEqual([]);
  });

  test("throws the same message it throws today, byte for byte", () => {
    // RFC-0003 §1 refactors this onto findRowDataTools. Connector authors read this string;
    // a refactor that quietly reworded it would be a worse outcome than not refactoring.
    expect(() =>
      assertNoRowDataTools([{ name: "bigquery_list" }, { name: "bigquery_get_rows" }]),
    ).toThrow(
      "no-row-data contract violated: connector must expose only schema/metadata tools, " +
        "but these look like row/cell/result fetchers: bigquery_get_rows (row-data segment " +
        '"rows"). Remove the tool, or — if a live-gated row tool is genuinely required — ' +
        "raise it as a discrete I17 design discussion (out of scope for the no-row-data tier).",
    );
  });
});

describe("findRowDataTools — structured offenders (RFC-0003 §1)", () => {
  test("returns no violations for a metadata-only surface", () => {
    expect(findRowDataTools([{ name: "bigquery_list" }, { name: "bigquery_get" }])).toEqual([]);
  });

  test("attributes a violation to the tool and the segment that matched", () => {
    expect(findRowDataTools([{ name: "bigquery_get_rows" }])).toEqual([
      { tool: "bigquery_get_rows", segment: "rows" },
    ]);
  });

  test("preserves input order rather than sorting", () => {
    expect(
      findRowDataTools([{ name: "zeta_scan" }, { name: "bigquery_list" }, { name: "alpha_rows" }]),
    ).toEqual([
      { tool: "zeta_scan", segment: "scan" },
      { tool: "alpha_rows", segment: "rows" },
    ]);
  });

  test("reports the FIRST matching segment in name order, and only one per tool", () => {
    expect(findRowDataTools([{ name: "svc_rows_preview" }])).toEqual([
      { tool: "svc_rows_preview", segment: "rows" },
    ]);
  });

  test("skips a candidate whose name is not a string, rather than flagging or throwing", () => {
    const tools = [{ name: 42 }, { name: null }, {}, { name: "svc_rows" }];
    expect(findRowDataTools(tools as never)).toEqual([{ tool: "svc_rows", segment: "rows" }]);
  });

  test("never inspects the description", () => {
    expect(
      findRowDataTools([{ name: "bigquery_list", description: "does not fetch rows or cells" }]),
    ).toEqual([]);
  });
});

describe("case folding is ASCII-only (RFC-0003 §2)", () => {
  test("folds ASCII A-Z", () => {
    expect(findRowDataTools([{ name: "BIGQUERY_GET_ROWS" }])).toEqual([
      { tool: "BIGQUERY_GET_ROWS", segment: "rows" },
    ]);
  });

  test("treats U+212A KELVIN SIGN as a boundary, not as a lowercase k", () => {
    // Unicode lowering maps U+212A to "k", joining it to `row` as `rowk` and hiding the
    // segment. ASCII-only folding leaves it non-alphanumeric, so it separates instead.
    expect(findRowDataTools([{ name: "svc_rowK" }])).toEqual([
      { tool: "svc_rowK", segment: "row" },
    ]);
  });

  test("treats U+0130 as a boundary — the verdict full lowering also reaches", () => {
    // Full mapping gives "i"+U+0307 (`queri`+`es`), Go's simple mapping gives "i"
    // (`queries` — an offender). ASCII folding agrees with the former: clean.
    expect(findRowDataTools([{ name: "svc_querİes" }])).toEqual([]);
  });

  test("does not fold non-ASCII letters into the segment alphabet", () => {
    expect(findRowDataTools([{ name: "分析_list" }])).toEqual([]);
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

describe("validateManifest — object-form permissions (RFC-0024)", () => {
  const perms = (permissions: unknown) =>
    validateManifest({ ...base(), permissions }).map((v) => ({ rule: v.rule, path: v.path }));

  test("accepts network hosts, host:port and filesystem read/write", () => {
    expect(
      perms({
        network: ["api.x.test", "imap.x.test:993"],
        filesystem: { read: [], write: [] },
      }),
    ).toEqual([]);
    expect(perms({})).toEqual([]);
    expect(perms({ network: [] })).toEqual([]);
  });

  test("still accepts the array form", () => {
    expect(perms(["read", "write"])).toEqual([]);
  });

  test("refuses a wildcard network entry at its own index", () => {
    expect(perms({ network: ["*.x"] })).toEqual([
      { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
    ]);
  });

  test("refuses IP literals, bad ports and a trailing dot", () => {
    for (const entry of [
      "1.2.3.4",
      "1.2.3.4:80",
      "a.com:0",
      "a.com:080",
      "a.com:65536",
      "a.com.",
    ]) {
      expect(perms({ network: [entry] })).toEqual([
        { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
      ]);
    }
    expect(perms({ network: ["a.com:65535", "a1.2b"] })).toEqual([]);
  });

  // The pattern is assembled from named parts. This holds it to the single-literal form it
  // replaced (the JSON Schema's own text, with `[0-9]`), entry by entry: a corpus of edge cases
  // plus every string up to length 5 over an alphabet that exercises each branch.
  test("assembled network pattern gives the same verdict as the original literal", () => {
    const original =
      /^(?=[^:]{1,253}(?::|$))[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*(:(6553[0-5]|655[0-2][0-9]|65[0-4][0-9]{2}|6[0-4][0-9]{3}|[1-5][0-9]{4}|[1-9][0-9]{0,3}))?$/;
    const originalNumeric = /^[0-9]+(\.[0-9]+)*(:[0-9]*)?$/;
    const accepted = (entry: string): boolean => perms({ network: [entry] }).length === 0;
    const reference = (entry: string): boolean =>
      original.test(entry) && !originalNumeric.test(entry);
    const corpus = [
      "a",
      "a.b",
      "-a",
      "a-",
      "a-b.c-d",
      "a..b",
      ".a",
      "a:",
      "a:0",
      "a:1",
      "a:65535",
      "a:65536",
      "a:99999",
      "a:6553",
      "a:655350",
      "a:1:2",
      "1.2.3.4",
      "1a.2",
      "a\n",
      "a.com\n:80",
      "٣.com",
      "a.٣",
      "a.com:٣",
      `${"a".repeat(63)}`,
      `${"a".repeat(64)}`,
      `a${"-".repeat(61)}a`,
      `a${"-".repeat(62)}a`,
    ];
    for (const entry of corpus) expect([entry, accepted(entry)]).toEqual([entry, reference(entry)]);
    const alphabet = ["a", "Z", "0", "5", "-", ".", ":", "6", "\n"];
    let frontier = [""];
    for (let len = 1; len <= 5; len++) {
      frontier = frontier.flatMap((prefix) => alphabet.map((c) => prefix + c));
      for (const entry of frontier) {
        if (accepted(entry) !== reference(entry))
          throw new Error(`verdicts differ on ${JSON.stringify(entry)}`);
      }
    }
  });

  test("applies the 253-character limit to the host part only", () => {
    const host = (n: number) => `${"a".repeat(63)}.`.repeat(3) + "a".repeat(n - 192);
    expect(host(253)).toHaveLength(253);
    expect(perms({ network: [`${host(253)}:993`] })).toEqual([]);
    expect(perms({ network: [`${host(254)}:993`] })).toHaveLength(1);
  });

  test("refuses a non-string network entry", () => {
    expect(perms({ network: [7] })).toEqual([
      { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
    ]);
  });

  test("refuses an unknown key, attributed to the key's own pointer", () => {
    expect(perms({ bogus: [] })).toEqual([
      { rule: "manifest.permissions.key", path: "/permissions/bogus" },
    ]);
  });

  test("refuses a ..-segment path, splitting on / and the backslash", () => {
    expect(perms({ filesystem: { read: ["a/../b"] } })).toEqual([
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/read/0" },
    ]);
    expect(perms({ filesystem: { write: ["a\\..\\b", "..", "ok"] } })).toEqual([
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/write/0" },
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/write/1" },
    ]);
    expect(perms({ filesystem: { read: ["a/..b", "x/./y"] } })).toEqual([]);
    expect(perms({ filesystem: { read: [""] } })).toEqual([
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/read/0" },
    ]);
  });

  test("a superseded child is suppressed by its parent", () => {
    expect(perms("read")).toEqual([{ rule: "manifest.permissions.type", path: "/permissions" }]);
    expect(perms({ network: "x" })).toEqual([
      { rule: "manifest.permissions.network", path: "/permissions/network" },
    ]);
    expect(perms({ filesystem: "x" })).toEqual([
      { rule: "manifest.permissions.filesystem", path: "/permissions/filesystem" },
    ]);
    expect(perms({ filesystem: { read: "x", write: ["a/../b"] } })).toEqual([
      { rule: "manifest.permissions.paths", path: "/permissions/filesystem/read" },
    ]);
    expect(perms({ filesystem: { execute: [] } })).toEqual([
      { rule: "manifest.permissions.filesystemkey", path: "/permissions/filesystem/execute" },
    ]);
  });

  // validateManifest never throws. An entry whose toString is not callable makes String()
  // throw, and parsed JSON can carry one: {"toString": null} is a plain object.
  test("reports an entry String() cannot convert, rather than throwing", () => {
    const hostile = JSON.parse('{"toString":null}') as unknown;
    expect(perms({ network: [hostile], filesystem: { read: [hostile] } })).toEqual([
      { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/read/0" },
    ]);
    expect(perms([hostile])).toEqual([
      { rule: "manifest.permissions.entry", path: "/permissions/0" },
    ]);
    const cv = validateManifest({ ...base(), contractVersions: [hostile] });
    expect(cv.map((v) => v.path)).toEqual(["/contractVersions/0"]);
    expect(cv[0]?.message).toBe("invalid manifest.contractVersions entry: an object");
  });

  // Spreading one violation per entry into push() passes every one as an argument, and the
  // engine's argument limit is far below what a parsed list can hold: Node throws RangeError
  // near 150,000, Bun near 1,000,000. Sized to fail on Bun; network reaches validateManifest's
  // own append, filesystem.read the pathentry rule's too.
  test("reports every entry of a very long list, rather than throwing", () => {
    const many = Array.from({ length: 1_000_000 }, () => "");
    expect(perms({ network: many })).toHaveLength(1_000_000);
    expect(perms({ filesystem: { read: many } })).toHaveLength(1_000_000);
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
