/**
 * The per-service lanes of the engineering-excellence brief.
 *
 * @moduleStability stable
 */

import type { CatalogSourced } from "./service-catalog.js";

// --- excellence ------------------------------------------------------------
// Gateway: `agents/_lib/excellence-types.ts`, `servicecatalog/service-view.ts`.
// The gateway's generic names (`Lane`, `ChangeRow`, `DoraMetricRow`, `DoraServiceRow`,
// `FlagsSummary`, `IncidentRow`) carry an `Excellence` prefix here, and `Sourced` /
// `ServiceSource` a `Catalog` one, because this package exports one flat namespace.

/** A lane's result: its data, or why it could not be computed — never a 0 for "unknown". */
export type ExcellenceLane<T> = { ok: true; value: T } | { ok: false; reason: string };

export type ExcellenceService = {
  id: string;
  declared: boolean;
  owners: CatalogSourced<string>[];
};

/**
 * Recent change of one declared service. `active` counts merged PRs and deploys, a null half
 * carrying its gap; `quiet` recorded none; `not_measurable` cannot be measured (the gaps say
 * why). Only `active` services are ranked.
 */
export type ExcellenceChangeRow =
  | {
      id: string;
      kind: "active";
      prs: number | null;
      prGap: string | null;
      deploys: number | null;
      deployGap: string | null;
      total: number;
    }
  | { id: string; kind: "quiet" }
  | { id: string; kind: "not_measurable"; gaps: string[] };

export type ExcellenceDoraMetricRow = {
  name: string;
  value: number | null;
  unit: string;
  gap: string | null;
};

export type ExcellenceDoraServiceRow = { id: string; metrics: ExcellenceDoraMetricRow[] };

export type ExcellenceFlagsSummary =
  | { kind: "unbound" }
  | {
      kind: "counts";
      stale: number;
      fresh: number;
      notJudged: number;
      archived: number;
      notApplicable: number;
      /** Up to 10 stale flags, oldest change first. */
      staleKeys: string[];
      /** Bound flag providers that returned no rows and are not synced. */
      unsynced: string[];
      /** Bound flag providers that are synced but whose bindings matched no rows. */
      zeroRows: string[];
      /** One line per binding whose provider has rows but which itself matches none. */
      emptyBindings: string[];
      /** Scoped declared services that bind no feature flags. */
      unboundServices: string[];
    };

export type ExcellenceIncidentRow =
  | {
      id: string;
      kind: "count";
      open: number;
      capped: boolean;
      /** Records whose status could not be determined: shown beside `open`, never as 0. */
      unknown: number;
      /** Bound incident sources not synced (the count covers the others). */
      unsynced: string[];
    }
  | { id: string; kind: "no_bindings" }
  | {
      id: string;
      /** A bound source has synced, but no incident record exists yet: unknown, never 0. */
      kind: "no_data";
      unsynced: string[];
    }
  | {
      id: string;
      /** Every incident source the service binds is unsynced: no count is honest. */
      kind: "unsynced";
      sources: string[];
    };

/**
 * One declared service's open security findings, deduplicated across scanners. Display-only.
 * `no_scanner_data` means none of its repositories has a finding of any status, so the index cannot
 * tell "no scanner" from "a scanner that found nothing": never a 0.
 */
export type ExcellenceSecurityRow =
  | {
      id: string;
      kind: "counts";
      critical: number;
      high: number;
      /** The oldest open critical: when it was first seen, and its CVE, advisory id, title, package or rule. */
      oldestCritical: { firstSeenMs: number; label: string } | null;
      /** The OTHER declared services that claim one of this service's repositories. */
      shared: string[];
      /** This service's repositories with no finding of any status: never folded into the counts. */
      uncoveredRepos: string[];
    }
  /** The service binds no forge repository. */
  | { id: string; kind: "no_repos" }
  | { id: string; kind: "no_scanner_data" };
