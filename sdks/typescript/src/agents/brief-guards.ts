/** @moduleStability stable */

import type { AgentName } from "./agent-names.js";
import type {
  CatchupBrief,
  ChangelogBrief,
  ConflictBrief,
  DecisionsBrief,
  ExcellenceBrief,
  ExpertBrief,
  GhostBrief,
  GlossaryBrief,
  HuddleBrief,
  ImpactBrief,
  JanitorBrief,
  NegotiateBrief,
  OncallBrief,
  OwnershipBrief,
  PreflightBrief,
  PremortemBrief,
  StandupBrief,
  WhyBrief,
} from "./brief-composites.js";
import { createBriefGuard } from "./guard-factory.js";

const STRICT = { requireQuery: true } as const;

export const isExpertBrief = createBriefGuard<ExpertBrief>(
  "expert",
  (b) => Array.isArray(b["ranked"]),
  STRICT,
);

export const isImpactBrief = createBriefGuard<ImpactBrief>(
  "impact",
  (b) => Array.isArray(b["affected"]),
  STRICT,
);

export const isCatchupBrief = createBriefGuard<CatchupBrief>(
  "catchup",
  (b) => Array.isArray(b["sections"]),
  STRICT,
);

export const isGhostBrief = createBriefGuard<GhostBrief>(
  "ghost",
  (b) => Array.isArray(b["findings"]),
  STRICT,
);

export const isConflictBrief = createBriefGuard<ConflictBrief>(
  "conflict",
  (b) => Array.isArray(b["collisions"]),
  STRICT,
);

export const isHuddleBrief = createBriefGuard<HuddleBrief>(
  "huddle",
  (b) => Array.isArray(b["contributions"]),
  STRICT,
);

export const isJanitorBrief = createBriefGuard<JanitorBrief>(
  "janitor",
  (b) => typeof b["idle"] === "boolean" && Array.isArray(b["peersTouched"]),
  STRICT,
);

export const isPreflightBrief = createBriefGuard<PreflightBrief>(
  "preflight",
  (b) =>
    Array.isArray(b["downstreams"]) &&
    typeof b["anyFailed"] === "boolean" &&
    typeof b["anyIncomplete"] === "boolean",
  STRICT,
);

export const isWhyBrief = createBriefGuard<WhyBrief>(
  "why",
  (b) => Array.isArray(b["findings"]),
  STRICT,
);

export const isGlossaryBrief = createBriefGuard<GlossaryBrief>(
  "glossary",
  (b) => Array.isArray(b["entries"]) && Array.isArray(b["suggestions"]),
  STRICT,
);

export const isDecisionsBrief = createBriefGuard<DecisionsBrief>(
  "decisions",
  (b) => Array.isArray(b["entries"]),
  STRICT,
);

export const isOwnershipBrief = createBriefGuard<OwnershipBrief>(
  "ownership",
  (b) => typeof b["coverage"] === "object" && b["coverage"] !== null,
  STRICT,
);

/** The four entry lists — the same fields the CLI's `isChangelogBriefLike` checks. */
export const isChangelogBrief = createBriefGuard<ChangelogBrief>(
  "changelog",
  (b) =>
    Array.isArray(b["mergedPrs"]) &&
    Array.isArray(b["deployments"]) &&
    Array.isArray(b["incidentsOpened"]) &&
    Array.isArray(b["incidentsResolved"]),
  STRICT,
);

/** The six lanes — the same fields the CLI's `isStandupBriefLike` checks. */
export const isStandupBrief = createBriefGuard<StandupBrief>(
  "standup",
  (b) =>
    Array.isArray(b["prsActive"]) &&
    Array.isArray(b["prsMerged"]) &&
    Array.isArray(b["reviews"]) &&
    Array.isArray(b["ticketsOpened"]) &&
    Array.isArray(b["incidents"]) &&
    Array.isArray(b["messages"]),
  STRICT,
);

/**
 * `incident` as a non-array object, plus the two lists — the CLI's `isOncallBriefLike`.
 * The incident is the one part the gateway never omits: it refuses rather than emit one.
 */
export const isOncallBrief = createBriefGuard<OncallBrief>(
  "oncall",
  (b) =>
    typeof b["incident"] === "object" &&
    b["incident"] !== null &&
    !Array.isArray(b["incident"]) &&
    Array.isArray(b["messages"]) &&
    Array.isArray(b["priorIncidents"]),
  STRICT,
);

/** The services in scope — the field the CLI's `isExcellenceBriefLike` checks. */
export const isExcellenceBrief = createBriefGuard<ExcellenceBrief>(
  "excellence",
  (b) => Array.isArray(b["services"]),
  STRICT,
);

/**
 * `subject` and `unavailableEvidence`, the two fields the gateway always fills. Every lane is
 * nullable, so none of them can distinguish this brief.
 */
export const isNegotiateBrief = createBriefGuard<NegotiateBrief>(
  "negotiate",
  (b) =>
    typeof b["subject"] === "object" &&
    b["subject"] !== null &&
    Array.isArray(b["unavailableEvidence"]),
  STRICT,
);

/**
 * The four lists and the cohort, which the gateway fills even on an uncovered-tracker brief
 * (empty, with an empty cohort). `epic` is nullable, so it is not checked.
 */
export const isPremortemBrief = createBriefGuard<PremortemBrief>(
  "premortem",
  (b) =>
    Array.isArray(b["services"]) &&
    typeof b["cohort"] === "object" &&
    b["cohort"] !== null &&
    Array.isArray(b["risks"]) &&
    Array.isArray(b["themes"]) &&
    Array.isArray(b["watchers"]),
  STRICT,
);

/** Agent name → its guard. Keyed by AGENT name, not by brief `kind`. */
export const BRIEF_GUARDS: { [A in AgentName]: (x: unknown) => boolean } = {
  expert: isExpertBrief,
  impact: isImpactBrief,
  catchup: isCatchupBrief,
  ghost: isGhostBrief,
  conflicts: isConflictBrief,
  huddle: isHuddleBrief,
  janitor: isJanitorBrief,
  preflight: isPreflightBrief,
  why: isWhyBrief,
  glossary: isGlossaryBrief,
  decisions: isDecisionsBrief,
  ownership: isOwnershipBrief,
  changelog: isChangelogBrief,
  standup: isStandupBrief,
  oncall: isOncallBrief,
  excellence: isExcellenceBrief,
  negotiate: isNegotiateBrief,
  premortem: isPremortemBrief,
};
