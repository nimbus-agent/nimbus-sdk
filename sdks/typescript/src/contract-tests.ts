/** @moduleStability frozen */

import { type AuditLogger, createScopedAuditLogger } from "./audit-logger.js";
import { CONTRACT_VERSION_PATTERN } from "./contract-version.js";
import { type HitlRequest, isHitlRequest } from "./hitl-request.js";
import type { ExtensionManifest } from "./types.js";

export class ExtensionContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExtensionContractError";
  }
}

const PERMS: ReadonlySet<string> = new Set(["read", "write", "delete"]);
const HITL: ReadonlySet<string> = new Set(["write", "delete"]);

/**
 * Blankness, defined rather than delegated.
 *
 * No two languages' trim functions agree: JavaScript's removes U+FEFF and not U+0085,
 * Python's does the reverse. A contract that says "trimmed" and leaves it there cannot be
 * implemented identically twice, so the set is written out — Unicode `White_Space` plus
 * U+FEFF — and published in `docs/spec/rules/v1/`. U+200B ZERO WIDTH SPACE is deliberately
 * outside it: invisible, but a character.
 */
const ALL_BLANK = /^[\p{White_Space}\uFEFF]*$/u;

/** The single-character form of {@link ALL_BLANK}'s class, for the scan in `trimBlank`. */
const BLANK_CHAR = /[\p{White_Space}\uFEFF]/u;

/**
 * Spelled `[0-9]` and not `\d` on purpose. JavaScript's `\d` is ASCII; Python's and Rust's
 * are Unicode-aware, so a binding transcribing `\d` would accept "١.٢.٣" — a version this
 * implementation rejects — while passing every other fixture in the corpus.
 */
const SEMVER_PREFIX = /^[0-9]+\.[0-9]+\.[0-9]+/;

function isNonBlankString(v: unknown): v is string {
  return typeof v === "string" && !ALL_BLANK.test(v);
}

/**
 * An invalid entry, spelled for a violation message, without throwing.
 *
 * Not `String(entry)`: parsed JSON can hand over `{"toString": null}`, a plain object whose
 * conversion throws, and `validateManifest` promises never to. Objects are named by kind — their
 * contents are the manifest's, already reachable through the violation's `path`.
 */
function describeEntry(entry: unknown): string {
  if (typeof entry === "object" && entry !== null) {
    return Array.isArray(entry) ? "an array" : "an object";
  }
  return typeof entry === "function" ? "a function" : String(entry);
}

/**
 * Append without spreading. `push(...items)` passes every item as an argument, and one violation
 * per entry of a parsed list can exceed the engine's argument limit (near 150,000 on Node), which
 * would turn a report into a RangeError.
 */
function appendAll<T>(target: T[], items: readonly T[]): void {
  for (const item of items) {
    target.push(item);
  }
}

/**
 * Trim the blank set from both ends, in one linear scan per end.
 *
 * Spelled as a scan rather than the obvious `/^BLANK+|BLANK+$/g` replace because that
 * pattern's second alternative is unanchored at the start: the engine tries it at every
 * position, and at each one inside a blank run it consumes the run greedily and then gives
 * it back a character at a time looking for `$`. That is quadratic in the length of an
 * *interior* run — measured at ~0.8s for 32k spaces and ~3.7s for 64k, doubling to
 * quadruple — and every caller here feeds it an untrusted third-party manifest field.
 *
 * Indexing by code unit is safe for this set specifically: every character in it is BMP and
 * none is a surrogate, so a scan can neither split a surrogate pair nor mistake half of one
 * for a blank. It stops at the first non-blank code unit at each end, which is where a pair
 * would begin.
 */
function trimBlank(s: string): string {
  let start = 0;
  let end = s.length;
  while (start < end && BLANK_CHAR.test(s.charAt(start))) {
    start += 1;
  }
  while (end > start && BLANK_CHAR.test(s.charAt(end - 1))) {
    end -= 1;
  }
  return s.slice(start, end);
}

/** One violated rule, attributed to the exact location that violated it. */
export interface ManifestViolation {
  /** Registry rule id, e.g. `manifest.permissions.entry`. Normative. */
  readonly rule: string;
  /** JSON Pointer into the manifest, e.g. `/permissions/2`. Normative. */
  readonly path: string;
  /** Human-facing text. Explicitly NOT part of the contract — free to improve. */
  readonly message: string;
}

/**
 * A rule from the published registry, paired with the check that detects it.
 *
 * Exported for `scripts/rules-guard.test.ts`, which asserts this table and
 * `docs/spec/rules/v1/manifest-rules.json` declare the same ids. Deliberately not
 * re-exported by `src/index.ts`, so it stays off the published surface.
 */
export interface ManifestRule {
  readonly id: string;
  readonly field: string;
  /** Rules that cannot meaningfully fire once this one has. See the registry. */
  readonly supersedes?: readonly string[];
  readonly check: (manifest: Record<string, unknown>) => ManifestViolation[];
}

const REQUIRED_STRING_FIELDS = [
  "id",
  "displayName",
  "version",
  "description",
  "author",
  "entrypoint",
] as const;

function requiredStringRule(field: string): ManifestRule {
  const rule = `manifest.${field}.required`;
  return {
    id: rule,
    field,
    check: (manifest) =>
      isNonBlankString(manifest[field])
        ? []
        : [{ rule, path: `/${field}`, message: `manifest.${field} is required` }],
  };
}

function arrayTypeRule(field: string): ManifestRule {
  const rule = `manifest.${field}.type`;
  return {
    id: rule,
    field,
    supersedes: [`manifest.${field}.entry`],
    check: (manifest) =>
      Array.isArray(manifest[field])
        ? []
        : [{ rule, path: `/${field}`, message: `manifest.${field} must be an array` }],
  };
}

function arrayEntryRule(field: string, allowed: ReadonlySet<string>): ManifestRule {
  const rule = `manifest.${field}.entry`;
  return {
    id: rule,
    field,
    check: (manifest) => {
      const value = manifest[field];
      if (!Array.isArray(value)) {
        return [];
      }
      const violations: ManifestViolation[] = [];
      for (let i = 0; i < value.length; i++) {
        const entry: unknown = value[i];
        if (typeof entry === "string" && allowed.has(entry)) {
          continue;
        }
        violations.push({
          rule,
          path: `/${field}/${i}`,
          message: `invalid manifest.${field} entry: ${describeEntry(entry)}`,
        });
      }
      return violations;
    },
  };
}

/**
 * Object-form `permissions` (RFC-0024). These three patterns are the JSON Schema's, character
 * for character — `docs/spec/schemas/v1/extension-manifest.schema.json` is the source of truth
 * and `scripts/schema-guard.test.ts` holds the two to the same verdict on every corpus case.
 * `\d` in a JavaScript RegExp is ASCII `[0-9]` only (it is the `\p{Nd}` forms that widen), so it
 * is the same set the schema's `[0-9]` names.
 *
 * The 253-character limit is on the HOST part only (the lookahead stops at the first `:`), so a
 * 253-character host with a `:993` suffix is valid. The all-numeric exclusion is on the whole
 * entry, which is what refuses an IPv4 literal that is lexically a valid label sequence.
 */
// The pattern is assembled from named parts so each stays readable; the assembled pattern accepts
// exactly what the JSON Schema's single literal accepts, which `contract-tests.test.ts` pins against the
// original single-literal form on a corpus plus a generated sweep.
const HOST_LABEL = `[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?`;
const HOST_LENGTH_LOOKAHEAD = `(?=[^:]{1,253}(?::|$))`;
const PORT_SUFFIX = String.raw`(?::(?:6553[0-5]|655[0-2]\d|65[0-4]\d{2}|6[0-4]\d{3}|[1-5]\d{4}|[1-9]\d{0,3}))?`;
const NETWORK_ENTRY = new RegExp(
  String.raw`^${HOST_LENGTH_LOOKAHEAD}${HOST_LABEL}(?:\.${HOST_LABEL})*${PORT_SUFFIX}$`,
);
const NETWORK_ALL_NUMERIC = /^\d+(\.\d+)*(:\d*)?$/;
const PATH_ENTRY = /^(?!(?:[^/\\]*[/\\])*\.\.(?:[/\\]|$))[\s\S]+$/;

const PERMISSION_KEYS: ReadonlySet<string> = new Set(["network", "filesystem"]);
const PATH_LISTS = ["read", "write"] as const;
const FILESYSTEM_KEYS: ReadonlySet<string> = new Set(["read", "write"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** RFC 6901 escaping of one reference token. */
function pointerToken(key: string): string {
  return key.replaceAll("~", "~0").replaceAll("/", "~1");
}

function isNetworkEntry(entry: unknown): boolean {
  return typeof entry === "string" && NETWORK_ENTRY.test(entry) && !NETWORK_ALL_NUMERIC.test(entry);
}

function isPathEntry(entry: unknown): boolean {
  return typeof entry === "string" && PATH_ENTRY.test(entry);
}

/** The object form's `permissions`, or undefined when it is absent or not an object. */
function permissionsObject(manifest: Record<string, unknown>): Record<string, unknown> | undefined {
  const value = manifest["permissions"];
  return isPlainObject(value) ? value : undefined;
}

/** The object form's `filesystem`, or undefined when it is absent or not an object. */
function filesystemObject(manifest: Record<string, unknown>): Record<string, unknown> | undefined {
  const value = permissionsObject(manifest)?.["filesystem"];
  return isPlainObject(value) ? value : undefined;
}

function unknownKeyViolations(
  rule: string,
  object: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  base: string,
  label: string,
): ManifestViolation[] {
  return Object.keys(object)
    .filter((key) => !allowed.has(key))
    .map((key) => ({
      rule,
      path: `${base}/${pointerToken(key)}`,
      message: `unknown ${label} key: ${key}`,
    }));
}

function entryViolations(
  rule: string,
  list: readonly unknown[],
  base: string,
  valid: (entry: unknown) => boolean,
  label: string,
): ManifestViolation[] {
  const violations: ManifestViolation[] = [];
  for (let i = 0; i < list.length; i++) {
    const entry: unknown = list[i];
    if (!valid(entry)) {
      violations.push({
        rule,
        path: `${base}/${i}`,
        message: `invalid ${label}: ${describeEntry(entry)}`,
      });
    }
  }
  return violations;
}

/** The nine `manifest.permissions.*` rules. `type` accepts the array form or the object form. */
const PERMISSIONS_TYPE: ManifestRule = {
  id: "manifest.permissions.type",
  field: "permissions",
  supersedes: [
    "manifest.permissions.entry",
    "manifest.permissions.key",
    "manifest.permissions.network",
    "manifest.permissions.networkentry",
    "manifest.permissions.filesystem",
    "manifest.permissions.filesystemkey",
    "manifest.permissions.paths",
    "manifest.permissions.pathentry",
  ],
  check: (manifest) => {
    const value = manifest["permissions"];
    return Array.isArray(value) || isPlainObject(value)
      ? []
      : [
          {
            rule: "manifest.permissions.type",
            path: "/permissions",
            message: "manifest.permissions must be an object or an array",
          },
        ];
  },
};

const PERMISSIONS_KEY: ManifestRule = {
  id: "manifest.permissions.key",
  field: "permissions",
  check: (manifest) => {
    const value = permissionsObject(manifest);
    return value === undefined
      ? []
      : unknownKeyViolations(
          "manifest.permissions.key",
          value,
          PERMISSION_KEYS,
          "/permissions",
          "manifest.permissions",
        );
  },
};

const PERMISSIONS_NETWORK: ManifestRule = {
  id: "manifest.permissions.network",
  field: "permissions",
  supersedes: ["manifest.permissions.networkentry"],
  check: (manifest) => {
    const value = permissionsObject(manifest)?.["network"];
    return value === undefined || Array.isArray(value)
      ? []
      : [
          {
            rule: "manifest.permissions.network",
            path: "/permissions/network",
            message: "manifest.permissions.network must be an array",
          },
        ];
  },
};

const PERMISSIONS_NETWORK_ENTRY: ManifestRule = {
  id: "manifest.permissions.networkentry",
  field: "permissions",
  check: (manifest) => {
    const value = permissionsObject(manifest)?.["network"];
    return Array.isArray(value)
      ? entryViolations(
          "manifest.permissions.networkentry",
          value,
          "/permissions/network",
          isNetworkEntry,
          "manifest.permissions.network entry",
        )
      : [];
  },
};

const PERMISSIONS_FILESYSTEM: ManifestRule = {
  id: "manifest.permissions.filesystem",
  field: "permissions",
  supersedes: [
    "manifest.permissions.filesystemkey",
    "manifest.permissions.paths",
    "manifest.permissions.pathentry",
  ],
  check: (manifest) => {
    const value = permissionsObject(manifest)?.["filesystem"];
    return value === undefined || isPlainObject(value)
      ? []
      : [
          {
            rule: "manifest.permissions.filesystem",
            path: "/permissions/filesystem",
            message: "manifest.permissions.filesystem must be an object",
          },
        ];
  },
};

const PERMISSIONS_FILESYSTEM_KEY: ManifestRule = {
  id: "manifest.permissions.filesystemkey",
  field: "permissions",
  check: (manifest) => {
    const value = filesystemObject(manifest);
    return value === undefined
      ? []
      : unknownKeyViolations(
          "manifest.permissions.filesystemkey",
          value,
          FILESYSTEM_KEYS,
          "/permissions/filesystem",
          "manifest.permissions.filesystem",
        );
  },
};

const PERMISSIONS_PATHS: ManifestRule = {
  id: "manifest.permissions.paths",
  field: "permissions",
  supersedes: ["manifest.permissions.pathentry"],
  check: (manifest) => {
    const value = filesystemObject(manifest);
    if (value === undefined) {
      return [];
    }
    const violations: ManifestViolation[] = [];
    for (const key of PATH_LISTS) {
      const list = value[key];
      if (list !== undefined && !Array.isArray(list)) {
        violations.push({
          rule: "manifest.permissions.paths",
          path: `/permissions/filesystem/${key}`,
          message: `manifest.permissions.filesystem.${key} must be an array`,
        });
      }
    }
    return violations;
  },
};

const PERMISSIONS_PATH_ENTRY: ManifestRule = {
  id: "manifest.permissions.pathentry",
  field: "permissions",
  check: (manifest) => {
    const value = filesystemObject(manifest);
    if (value === undefined) {
      return [];
    }
    // `paths` supersedes this rule as a whole, as the registry declares: one list that is not
    // an array silences the entry check on the other list too, so a binding reports one
    // violation for the structural fault rather than a mix of structural and per-entry ones.
    if (PATH_LISTS.some((key) => value[key] !== undefined && !Array.isArray(value[key]))) {
      return [];
    }
    const violations: ManifestViolation[] = [];
    for (const key of PATH_LISTS) {
      const list = value[key];
      if (Array.isArray(list)) {
        appendAll(
          violations,
          entryViolations(
            "manifest.permissions.pathentry",
            list,
            `/permissions/filesystem/${key}`,
            isPathEntry,
            `manifest.permissions.filesystem.${key} entry`,
          ),
        );
      }
    }
    return violations;
  },
};

const RUNTIME_ENUM: ManifestRule = {
  id: "manifest.runtime.enum",
  field: "runtime",
  check: (manifest) =>
    manifest["runtime"] === "bun" ||
    manifest["runtime"] === "node" ||
    manifest["runtime"] === "python"
      ? []
      : [
          {
            rule: "manifest.runtime.enum",
            path: "/runtime",
            message: 'manifest.runtime must be "bun", "node", or "python"',
          },
        ],
};

const MIN_VERSION_REQUIRED: ManifestRule = {
  id: "manifest.minNimbusVersion.required",
  field: "minNimbusVersion",
  supersedes: ["manifest.minNimbusVersion.semver"],
  check: (manifest) =>
    isNonBlankString(manifest["minNimbusVersion"])
      ? []
      : [
          {
            rule: "manifest.minNimbusVersion.required",
            path: "/minNimbusVersion",
            message: "manifest.minNimbusVersion is required",
          },
        ],
};

const MIN_VERSION_SEMVER: ManifestRule = {
  id: "manifest.minNimbusVersion.semver",
  field: "minNimbusVersion",
  check: (manifest) => {
    const value = manifest["minNimbusVersion"];
    if (!isNonBlankString(value) || SEMVER_PREFIX.test(trimBlank(value))) {
      return [];
    }
    return [
      {
        rule: "manifest.minNimbusVersion.semver",
        path: "/minNimbusVersion",
        message: "manifest.minNimbusVersion must start with semver x.y.z",
      },
    ];
  },
};

const CONTRACT_VERSIONS_TYPE: ManifestRule = {
  id: "manifest.contractVersions.type",
  field: "contractVersions",
  supersedes: ["manifest.contractVersions.nonempty", "manifest.contractVersions.entry"],
  check: (manifest) => {
    const value = manifest["contractVersions"];
    // Absent is valid: the field is optional in v1, and absence means ["1"].
    return value === undefined || Array.isArray(value)
      ? []
      : [
          {
            rule: "manifest.contractVersions.type",
            path: "/contractVersions",
            message: "manifest.contractVersions must be an array",
          },
        ];
  },
};

const CONTRACT_VERSIONS_NONEMPTY: ManifestRule = {
  id: "manifest.contractVersions.nonempty",
  field: "contractVersions",
  check: (manifest) => {
    const value = manifest["contractVersions"];
    return Array.isArray(value) && value.length === 0
      ? [
          {
            rule: "manifest.contractVersions.nonempty",
            path: "/contractVersions",
            message: "manifest.contractVersions must declare at least one version when present",
          },
        ]
      : [];
  },
};

const CONTRACT_VERSIONS_ENTRY: ManifestRule = {
  id: "manifest.contractVersions.entry",
  field: "contractVersions",
  check: (manifest) => {
    const value = manifest["contractVersions"];
    if (!Array.isArray(value)) {
      return [];
    }
    const violations: ManifestViolation[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < value.length; i++) {
      const entry: unknown = value[i];
      if (typeof entry !== "string" || !CONTRACT_VERSION_PATTERN.test(entry)) {
        violations.push({
          rule: "manifest.contractVersions.entry",
          path: `/contractVersions/${i}`,
          message: `invalid manifest.contractVersions entry: ${describeEntry(entry)}`,
        });
        continue;
      }
      if (seen.has(entry)) {
        violations.push({
          rule: "manifest.contractVersions.entry",
          path: `/contractVersions/${i}`,
          message: `duplicate manifest.contractVersions entry: ${entry}`,
        });
        continue;
      }
      seen.add(entry);
    }
    return violations;
  },
};

/**
 * The manifest rules, in the order their messages are joined.
 *
 * That order is load-bearing: `runContractTests` concatenates the messages, and connector
 * authors read the result. Reordering this table rewords every multi-error failure — which is
 * why the contractVersions rules were appended rather than filed next to the other array rules.
 */
export const MANIFEST_RULES: readonly ManifestRule[] = [
  ...REQUIRED_STRING_FIELDS.map(requiredStringRule),
  RUNTIME_ENUM,
  PERMISSIONS_TYPE,
  arrayEntryRule("permissions", PERMS),
  PERMISSIONS_KEY,
  PERMISSIONS_NETWORK,
  PERMISSIONS_NETWORK_ENTRY,
  PERMISSIONS_FILESYSTEM,
  PERMISSIONS_FILESYSTEM_KEY,
  PERMISSIONS_PATHS,
  PERMISSIONS_PATH_ENTRY,
  arrayTypeRule("hitlRequired"),
  arrayEntryRule("hitlRequired", HITL),
  MIN_VERSION_REQUIRED,
  MIN_VERSION_SEMVER,
  CONTRACT_VERSIONS_TYPE,
  CONTRACT_VERSIONS_NONEMPTY,
  CONTRACT_VERSIONS_ENTRY,
];

/**
 * Every rule a manifest violates, without throwing.
 *
 * Takes `unknown` because a manifest is parsed JSON: the declared type is a claim about a
 * file on disk, not a guarantee. A non-object reports every required-field rule rather than
 * failing, so a binding reaches the whole rule set however malformed the input is.
 */
export function validateManifest(manifest: unknown): ManifestViolation[] {
  const record: Record<string, unknown> =
    typeof manifest === "object" && manifest !== null ? (manifest as Record<string, unknown>) : {};
  const violations: ManifestViolation[] = [];
  for (const rule of MANIFEST_RULES) {
    appendAll(violations, rule.check(record));
  }
  return violations;
}

/**
 * One of the two v1 self-checks `runContractTests` ends with, both of which check this SDK's
 * own code — here the logger `createScopedAuditLogger` builds — so in a working build
 * neither can fail. Each takes the thing it checks as a parameter so its tests can hand it
 * a broken one, and is exported for those tests alone: `index.ts` re-exports this module by
 * name, so neither self-check reaches the published surface.
 */
export function assertV1AuditLoggerShape(
  logger: AuditLogger /* NOSONAR S1874: the deprecated logger is what this v1 self-check verifies */,
  extensionId: string,
): void {
  const ret = logger.log("test.action", {});
  if (typeof ret.then !== "function") {
    throw new ExtensionContractError(
      `AuditLogger.log must return a Promise (extension ${extensionId})`,
    );
  }
}

/**
 * The other v1 self-check, against `isHitlRequest` unless a test passes a stand-in. Same
 * arrangement as {@link assertV1AuditLoggerShape}: exported for its tests, never re-exported.
 */
export function assertV1HitlRequestGuard(guard: (value: unknown) => boolean = isHitlRequest): void {
  const good: HitlRequest = { actionId: "x", summary: "y" };
  if (!guard(good)) {
    throw new ExtensionContractError("isHitlRequest must accept a valid HitlRequest");
  }
  if (guard({})) {
    throw new ExtensionContractError("isHitlRequest must reject an empty object");
  }
  if (guard({ actionId: "", summary: "y" })) {
    throw new ExtensionContractError("isHitlRequest must reject empty actionId");
  }
}

/**
 * Tool-name segments that indicate a tool fetches actual ROW / CELL / query-result
 * data (including log EVENTS) — as opposed to schema/metadata. Used by
 * {@link assertNoRowDataTools}.
 *
 * The service prefix of a tool name must be a single token (e.g. `bigquery_list`,
 * not `big_query_list`) so that, for example, `bigquery` never splits into a
 * spurious `query` segment.
 */
export const ROW_DATA_TOOL_SEGMENTS: ReadonlySet<string> = new Set<string>([
  "query",
  "queries",
  "row",
  "rows",
  "cell",
  "cells",
  "record",
  "records",
  "event",
  "events",
  "result",
  "results",
  "tabledata",
  "scan",
  "sample",
  "samples",
  "select",
  "values",
  "preview",
  "head",
  "dump",
  "export",
  "download",
]);

/** A registered MCP tool, reduced to the fields the no-row-data check inspects. */
export interface RowDataToolCandidate {
  readonly name: string;
  readonly description?: string;
}

/**
 * Case folding, spelled out in ASCII.
 *
 * `toLowerCase` is the most locale- and Unicode-table-dependent operation this check could
 * perform, and published as contract it is a trap: Java's is locale-sensitive by default
 * (under a Turkish locale "QUERIES" folds to "querıes", which segments as `quer`+`es` and
 * misses the offender), and Go's uses *simple* case mapping where JavaScript, Python, and
 * Rust use *full* (so U+0130 becomes "i" there and "i"+U+0307 here).
 *
 * Mapping only U+0041–U+005A needs no tables, has no locale, and admits no
 * simple-versus-full question. A scan of U+0080–U+10FFFF finds exactly two code points
 * whose lowercase mapping reaches ASCII — U+0130 and U+212A — so that is the entire
 * difference, and only U+212A is behaviorally reachable. See `docs/spec/predicates/v1/`.
 */
function foldAscii(name: string): string {
  // `codePointAt`/`fromCodePoint` rather than the `charCode` pair purely to keep the
  // surrogate-unsafe APIs out of the file. The match is `[A-Z]`, so the argument is always
  // one ASCII code unit and the two spellings are identical here.
  return name.replace(/[A-Z]/g, (c) => String.fromCodePoint((c.codePointAt(0) ?? 0) + 32));
}

function toolNameSegments(name: string): string[] {
  return foldAscii(name)
    .split(/[^a-z0-9]+/)
    .filter((s) => s.length > 0);
}

/** One tool whose name looks like a row/cell/result fetcher. */
export interface RowDataViolation {
  /** The offending tool's name, verbatim. Normative. */
  readonly tool: string;
  /** The matched segment, from the published set. Normative. */
  readonly segment: string;
}

/**
 * Every tool whose name looks like a row/cell fetcher, without throwing.
 *
 * The structured counterpart to {@link assertNoRowDataTools}, which is now a wrapper around
 * it. A caller that wants to know *which* tool is wrong should not have to provoke and catch
 * an exception to find out, and the conformance corpus asserts on these pairs rather than on
 * message text — see `docs/spec/predicates/v1/`.
 *
 * Violations come out in **input order**, and at most one per candidate: a tool list is an
 * ordered sequence every language iterates identically, so preserving that order pins more
 * than sorting would. (The manifest rules sort, because an object's members have no order.)
 */
export function findRowDataTools(tools: ReadonlyArray<RowDataToolCandidate>): RowDataViolation[] {
  const violations: RowDataViolation[] = [];
  for (const tool of tools) {
    // A tool surface is parsed JSON like anything else crossing this boundary: a candidate
    // whose name is not a string is skipped, not flagged and not an error. No blankness
    // check — a blank name yields no segments anyway, so the branch was unobservable.
    if (typeof tool?.name !== "string") {
      continue;
    }
    const segment = toolNameSegments(tool.name).find((s) => ROW_DATA_TOOL_SEGMENTS.has(s));
    if (segment !== undefined) {
      violations.push({ tool: tool.name, segment });
    }
  }
  return violations;
}

/**
 * Tier-3 "no-row-data" contract assertion. A warehouse / logging / query connector
 * must expose ONLY schema/metadata tools (list / get / search over datasets, tables,
 * schemas, jobs, log groups, models, expectation suites …) and MUST NOT register any
 * tool that pulls actual row / cell / query-result data into the local index.
 *
 * Enforcement is structural at the connector surface (NOT a runtime Gateway
 * invariant): if the connector never registers a row/cell tool there is nothing to
 * block at runtime. This assertion is the executable backstop — call it from the
 * connector's contract test with its registered tool surface so that a future edit
 * adding a `<svc>_run_query` / `<svc>_get_rows` / `<svc>_sample` / `<svc>_scan` tool
 * fails CI. A connector that genuinely needs a live-gated row tool is a discrete
 * `I17` design discussion, out of scope for the no-row-data tier.
 *
 * The check is name-based (tool descriptions are not scanned, to avoid false
 * positives like "does not fetch rows"). Each tool name is split on non-alphanumeric
 * boundaries and rejected if any segment is in {@link ROW_DATA_TOOL_SEGMENTS}.
 *
 * @throws {ExtensionContractError} if any tool name looks like a row/cell fetcher.
 */
export function assertNoRowDataTools(
  tools: ReadonlyArray<RowDataToolCandidate>,
  context = "connector",
): void {
  const offenders = findRowDataTools(tools).map(
    (v) => `${v.tool} (row-data segment "${v.segment}")`,
  );
  if (offenders.length > 0) {
    throw new ExtensionContractError(
      `no-row-data contract violated: ${context} must expose only schema/metadata tools, ` +
        `but these look like row/cell/result fetchers: ${offenders.join(", ")}. Remove the ` +
        `tool, or — if a live-gated row tool is genuinely required — raise it as a discrete ` +
        `I17 design discussion (out of scope for the no-row-data tier).`,
    );
  }
}

/**
 * Validates a {@link ExtensionManifest} for CI / `nimbus test` (no network, no Gateway).
 */
export async function /* NOSONAR S7503: frozen async API; without async a failed check would throw instead of rejecting */ runContractTests(
  manifest: ExtensionManifest,
): Promise<void> {
  const violations = validateManifest(manifest);
  if (violations.length > 0) {
    throw new ExtensionContractError(violations.map((v) => v.message).join("; "));
  }
  assertV1HitlRequestGuard();
  assertV1AuditLoggerShape(
    createScopedAuditLogger(manifest.id, async () => {}),
    manifest.id,
  );
}
