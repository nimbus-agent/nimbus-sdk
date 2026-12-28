/**
 * The evidence lanes of the negotiation brief.
 *
 * @moduleStability stable
 */

// --- negotiate -------------------------------------------------------------
// Gateway: `agents/_lib/negotiate-types.ts`.

export type NegotiateSubject = {
  personId: string | null;
  /** Since 12.21.0 the gateway also sends `"github"`, as `SelfPersonSource` says. */
  source: "override" | "git" | "os" | "unresolved" | "explicit";
  displayName: string | null;
  /** True when `--person` named someone other than the resolved local user. */
  isOther: boolean;
};

/** `total` is what an aggregate SHOULD have covered; `covered` is what it did. */
export type NegotiateCoverage = {
  covered: number;
  total: number;
};

/** One item behind a lane's count. `url` is null when the connector recorded none. */
export type NegotiateEvidenceRef = {
  title: string;
  url: string | null;
};

/** A capped evidence list; `total - refs.length` is how many were left out. */
export type NegotiateEvidence = {
  refs: NegotiateEvidenceRef[];
  total: number;
};

/**
 * Agent-caused artifacts: `excluded` were removed from the lane's counts; `unmatched` could not
 * be and may still be counted, so it is a lower bound on agent influence.
 */
export type NegotiateAgentActions = {
  excluded: number;
  unmatched: number;
};

/** Docs, notes and messages authored. A zero here is a real zero, not "could not compute". */
export type NegotiateWriting = {
  docs: number;
  notes: number;
  messages: number;
  evidence: NegotiateEvidence;
  agentActions: NegotiateAgentActions;
};

export type NegotiateDecisions = {
  authored: number;
  /** Decisions whose source item has no author — counted, never dropped. */
  unattributable: number;
  /** Drawn from `authored` only, never from `unattributable`. */
  evidence: NegotiateEvidence;
};

export type NegotiateAuthoredPrs = {
  count: number;
  merged: number;
  mergedCoverage: NegotiateCoverage;
  evidence: NegotiateEvidence;
  stats: { additions: number; deletions: number; changedFiles: number } | null;
  statsCoverage: NegotiateCoverage;
};

export type NegotiateReviewedPrs = {
  count: number;
  approved: number;
  changesRequested: number;
  /** `commented`, `dismissed`, or a null state — counted, never dropped. */
  otherOrUnknown: number;
  evidence: NegotiateEvidence;
};

export type NegotiateTickets = {
  opened: number;
  closedByAuthoredPr: number;
  agentActions: NegotiateAgentActions;
  /** The issues behind `opened`; `closedByAuthoredPr` is deliberately not cited. */
  evidence: NegotiateEvidence;
};

/** Ownership aggregated to directory and service level — never files. */
export type NegotiateOwnership = {
  services: string[];
  directories: string[];
  /** Null when the ownership pass has never run. */
  lastPassAt: number | null;
  /** True when the result was clipped. */
  truncated: boolean;
  /** `git:`-prefixed person entities in the whole index — never an attribution to the subject. */
  unmappedIdentitiesInIndex: number;
};

/**
 * Incident work attributed to the subject. `unattributable` is a fact about the index
 * (in-window incidents with no person edge), not about this person.
 */
export type NegotiateIncidents = {
  resolved: number;
  assigned: number;
  unattributable: number;
  /** Sentry error issues assigned to the subject — never summed into incident work. */
  errorIssuesAssigned: number;
  evidence: NegotiateEvidence;
};
