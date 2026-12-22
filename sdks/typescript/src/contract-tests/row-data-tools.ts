/**
 * Finding tools whose name says they return row data.
 *
 * @moduleStability frozen
 */

import { ExtensionContractError } from "./contract-error.js";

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
