/**
 * The cohort, risks and watcher proposals of the pre-mortem brief.
 *
 * @moduleStability stable
 */

// --- premortem -------------------------------------------------------------
// Gateway: `agents/_lib/premortem-types.ts`, `premortem/cohort.ts`, `premortem/risks.ts`,
// `premortem/theme-store.ts`, `premortem/watcher-proposals.ts`. The gateway's generic names
// (`CohortCandidate`, `CohortResult`, `Risk`, `RiskKind`, `WatcherProposal`,
// `ProposalRiskKind`) carry a `Premortem` prefix here.

export type PremortemEpicView = {
  itemId: string;
  /** A Jira key, or a Linear project's slug id (else its name); never a Linear UUID. */
  key: string;
  title: string;
  /**
   * Absent means a Jira epic. Since 12.23.0 the gateway also sends `"monday"`; the type names it
   * from the next major (`docs/DEPRECATION-POLICY.md`).
   */
  tracker?: "linear";
};

/** A resolved epic comparable to the target. */
export type PremortemCohortCandidate = {
  itemId: string;
  key: string;
  title: string;
  services: string[];
  /** Null when the sync never recorded one; cycle time skips these. */
  createdAtMs: number | null;
  resolvedAtMs: number;
  statusCategory: "done" | "canceled";
  childCount: number;
  score: number;
};

export type PremortemCohortResult = {
  members: PremortemCohortCandidate[];
  scannedCount: number;
  oldestResolvedAtMs: number | null;
};

export type PremortemRiskKind =
  | "cycle_time"
  | "size_overrun"
  | "review_drag"
  | "incident_coupling"
  | "abandonment";

export type PremortemRisk = {
  kind: PremortemRiskKind;
  /** Rendered sentence for the brief. */
  summary: string;
  /** Null when the cohort cannot support this risk — the brief prints a named gap. */
  value: number | null;
  /** True when the figure is an expectation about a young epic, not a comparison. */
  expectationOnly: boolean;
};

export type PremortemTheme = {
  id: string;
  service: string;
  label: string;
  status: "extracted" | "demoted";
  confidence: number;
  evidenceCount: number;
  lastSeenAt: number;
};

/** The two kinds of paused watcher pre-mortem proposes per affected service. */
export type PremortemProposalRiskKind = "incident_coupling" | "deploy_failure";

/**
 * One watcher pre-mortem proposed. `created` means building the brief WROTE a paused watcher
 * row and its tombstone; `already_present` means the row existed; `suppressed` means the owner
 * deleted it earlier and its tombstone kept it from being re-created.
 */
export type PremortemWatcherProposal = {
  watcherId: string;
  service: string;
  riskKind: PremortemProposalRiskKind;
  state: "created" | "already_present" | "suppressed";
};
