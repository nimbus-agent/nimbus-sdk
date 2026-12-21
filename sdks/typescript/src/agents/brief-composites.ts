/** @moduleStability stable */

import type { AgentName } from "./agent-names.js";
import type {
  AgentBriefBase,
  CatchupSection,
  ChangelogCounts,
  ChangelogRow,
  ConflictType,
  DecisionsEntry,
  ExcellenceChangeRow,
  ExcellenceDoraServiceRow,
  ExcellenceFlagsSummary,
  ExcellenceIncidentRow,
  ExcellenceLane,
  ExcellenceSecurityRow,
  ExcellenceService,
  ExpertFinding,
  GlossaryEntry,
  GlossaryMatchedVia,
  ImpactFinding,
  JanitorPeerTouch,
  NegotiateAuthoredPrs,
  NegotiateDecisions,
  NegotiateIncidents,
  NegotiateOwnership,
  NegotiateReviewedPrs,
  NegotiateSubject,
  NegotiateTickets,
  NegotiateWriting,
  OncallChange,
  OncallCiRun,
  OncallCounts,
  OncallDeployment,
  OncallIncident,
  OncallMessage,
  OncallOnCallNow,
  OncallOtherIncident,
  OncallPriorIncident,
  OncallSelection,
  OncallServiceBinding,
  OncallSyncFreshness,
  OwnershipCodeownersAnswer,
  OwnershipCoverage,
  OwnershipServiceAnswer,
  OwnershipTargetView,
  PreflightDownstream,
  PremortemCohortResult,
  PremortemEpicView,
  PremortemRisk,
  PremortemTheme,
  PremortemWatcherProposal,
  StandupCounts,
  StandupIdentity,
  StandupRow,
  SynthesisProvenance,
  WhyChangeSubject,
  WhyFinding,
  WhyItemSubject,
  WhySubject,
} from "./brief-types.js";

/** Expertise confidence band. Mirrored by the gateway's federation layer. */
export type ExpertiseRank = "high" | "medium" | "low" | "none";

export type ImpactCategory =
  | "service"
  | "pipeline"
  | "dashboard"
  | "oncall_rotation"
  | "downstream_repo";

/** A leak-proof projection of a federated item (no metadata). */
export type FederatedItemLite = {
  title: string;
  snippet: string;
  service: string;
  modifiedAt: number;
};

export type GhostFinding = {
  peerId: string;
  expert: string | null;
  rank: ExpertiseRank;
  context: FederatedItemLite[];
  suggestedContact: string;
};

export type ConflictFinding = {
  peerId: string;
  who: string | null;
  service: string;
  collisionType: ConflictType;
  title: string;
  snippet: string;
  modifiedAt: number;
};

export type HuddleContribution = {
  peerId: string;
  who: string | null;
  prs: FederatedItemLite[];
  tickets: FederatedItemLite[];
  incidents: FederatedItemLite[];
};

export type ExpertBrief = AgentBriefBase & {
  kind: "expert";
  /**
   * `topicOrFile` stays REQUIRED and is never widened to a union or to null.
   * `expert` grew an `itemUrl` arm upstream, and on that arm the gateway fills
   * `topicOrFile` with the item URL — so a consumer reading only the original
   * field still gets the thing that was actually asked about, rather than an
   * invented topic. Turning it into `string | null` or into a union would break
   * every existing reader, which is the trap `WhyChangeSubject` set.
   *
   * `itemUrl` names the same subject under its own key, for a consumer that
   * wants to know the question was item-shaped without pattern-matching a URL.
   */
  query: { topicOrFile: string; itemUrl?: string | null };
  ranked: ExpertFinding[];
};

export type ImpactBrief = AgentBriefBase & {
  kind: "impact";
  query: { fileOrPrUrl: string };
  startEntityId: string | null;
  affected: ImpactFinding[];
};

export type CatchupBrief = AgentBriefBase & {
  kind: "catchup";
  query: { sinceMs: number };
  selfPersonId: string | null;
  involvement: {
    ownedServices: string[];
    activeRepos: string[];
    incidentServices: string[];
    collaboratorPersonIds: string[];
  };
  sections: CatchupSection[];
};

export type GhostBrief = AgentBriefBase & {
  kind: "ghost";
  query: { file: string };
  startEntityId: string | null;
  findings: GhostFinding[];
};

export type ConflictBrief = AgentBriefBase & {
  kind: "conflict";
  query: { file: string };
  startEntityId: string | null;
  collisions: ConflictFinding[];
};

export type HuddleBrief = AgentBriefBase & {
  kind: "huddle";
  query: { sinceMs: number };
  contributions: HuddleContribution[];
};

export type JanitorBrief = AgentBriefBase & {
  kind: "janitor";
  query: { resourceRef: string; idleDays: number };
  idle: boolean;
  proposalSuppressed: boolean;
  cleanupAction: string | null;
  peersClear: number;
  peersTouched: JanitorPeerTouch[];
};

export type PreflightBrief = AgentBriefBase & {
  kind: "preflight";
  query: { ref: string; namespace: string };
  downstreams: PreflightDownstream[];
  anyFailed: boolean;
  anyIncomplete: boolean;
};

export type WhyBrief = AgentBriefBase & {
  kind: "why";
  query: { ref: string; line: number | null };
  subject: WhySubject | null;
  /**
   * The pull request (or merge request) this brief is about, when it was asked
   * with `prUrl` rather than a `ref`.
   *
   * Three states, and they differ:
   * - **absent** — a `ref`-shaped question. There was no change subject to resolve.
   * - **`null`** — a `prUrl`-shaped question whose subject did not resolve: not
   *   indexed, ambiguous, or resolved to an item that is not a pull request. This
   *   mirrors `subject: null` for a `ref` that could not be resolved.
   * - **a value** — a `prUrl`-shaped question that resolved.
   *
   * On the `prUrl` arm `subject` is always null: the two are alternatives, not a
   * union, and no brief carries both. The type cannot enforce that invariant —
   * the gateway upholds it.
   *
   * Optional, so every brief written before this field existed still satisfies the
   * type. That is what keeps this a minor release.
   */
  changeSubject?: WhyChangeSubject | null;
  /**
   * The indexed item this brief is about, when it was asked with `itemUrl` — an
   * issue or an incident rather than a pull request or a line.
   *
   * The same three states as `changeSubject` above, for the same reasons:
   * **absent** on any other arm, **`null`** when an `itemUrl` question resolved
   * to nothing (or to an item with no `graph_entity`, which the lanes cannot
   * answer from), and **a value** when it resolved.
   *
   * On this arm `subject` and `changeSubject` are both null. All three are
   * alternatives, not a union; the type cannot enforce that and the gateway
   * upholds it.
   *
   * Optional, so every brief written before this field existed still satisfies
   * the type — the same reasoning that kept `changeSubject` a minor.
   */
  itemSubject?: WhyItemSubject | null;
  findings: WhyFinding[];
};

export type GlossaryBrief = AgentBriefBase & {
  kind: "glossary";
  query: { term: string | null; limit: number };
  /** `term` = resolved; `miss` = unknown term with suggestions; `list` = no argument. */
  mode: "list" | "term" | "miss";
  entries: GlossaryEntry[];
  matchedVia: GlossaryMatchedVia;
  suggestions: string[];
  stats: {
    /** Consolidated terms the current source mapping lets the reader see. */
    total: number;
    /**
     * Consolidated terms the current source mapping hides — not part of `total`. Optional
     * because a gateway before source mapping does not send it.
     */
    hidden?: number;
    pending: number;
    vetoed: number;
    /** Subset of `total` — authored in `[glossary.terms]`. */
    manual: number;
    /**
     * Subset of `total` — captured from an MCP agent. Optional because a gateway before the
     * MCP capture sink does not send it.
     */
    agent?: number;
    lastPassAt: number | null;
    /** Source items indexed with a truncated body, within this brief's window. */
    truncatedSources: number;
  };
};

export type DecisionsBrief = AgentBriefBase & {
  kind: "decisions";
  query: {
    /** The resolved ABSOLUTE cutoff, not the duration the caller sent. */
    sinceMs: number;
    service: string | null;
    minConfidence: number;
    explain: boolean;
  };
  entries: DecisionsEntry[];
  stats: {
    total: number;
    pending: number;
    extracted: number;
    vetoed: number;
    lastPassAt: number | null;
    truncatedSources: number;
  };
};

export type OwnershipBrief = AgentBriefBase & {
  kind: "ownership";
  query: {
    path: string | null;
    service: string | null;
    /** The item the caller asked about, when they asked by item. */
    itemUrl: string | null;
  };
  /** Null in summary mode, and when a path resolved to no graph entity. */
  target: OwnershipTargetView | null;
  parentDirectory: OwnershipTargetView | null;
  /** The service the path's root (or the requested service) rolls up to, with its owners. */
  service: OwnershipServiceAnswer | null;
  /**
   * The path's CODEOWNERS answer; null for a service or summary query. Optional because a
   * gateway before CODEOWNERS support does not send it.
   */
  codeowners?: OwnershipCodeownersAnswer | null;
  coverage: OwnershipCoverage;
};

/**
 * What changed in a window: merged PRs, deployments, incidents opened and resolved.
 * Gateway: `agents/_lib/changelog-types.ts`.
 */
export type ChangelogBrief = AgentBriefBase & {
  kind: "changelog";
  query: {
    /** The resolved ABSOLUTE cutoff, not the lookback duration the caller sent. */
    sinceMs: number;
    nowMs: number;
    service: string | null;
  };
  mergedPrs: ChangelogRow[];
  deployments: ChangelogRow[];
  incidentsOpened: ChangelogRow[];
  incidentsResolved: ChangelogRow[];
  /** Pre-cap totals — what the window held, not what is listed. */
  counts: ChangelogCounts;
  /** Entries timed by `item.modified_at` rather than an event field, on the pre-cap basis. */
  indexTimedCount: number;
  /** Merged PRs on a forge that writes no `merged_at`, so invisible to this brief. */
  nonGithubMergedPrs: number;
  /** Per-category entries dropped by the display cap. */
  truncatedCount: number;
};

/**
 * One person's day: their PRs, reviews, tickets, incidents and messages in a window.
 * Gateway: `agents/_lib/standup-types.ts`.
 */
export type StandupBrief = AgentBriefBase & {
  kind: "standup";
  query: {
    /** The resolved ABSOLUTE cutoff, not the lookback duration the caller sent. */
    sinceMs: number;
    nowMs: number;
  };
  identity: StandupIdentity;
  /** Unmerged PRs of mine the index touched in the window. */
  prsActive: StandupRow[];
  prsMerged: StandupRow[];
  reviews: StandupRow[];
  ticketsOpened: StandupRow[];
  incidents: StandupRow[];
  messages: StandupRow[];
  /** Pre-cap totals — what the window held, not what is listed. */
  counts: StandupCounts;
  /** Distinct Slack threads the window's messages touched, on the pre-cap basis. */
  threadCount: number;
  /** Entries on a `last_touch` basis, which can sit in the wrong window, on the pre-cap basis. */
  approximateCount: number;
  /** Merged PRs on a forge that writes no `merged_at`, so invisible to this brief. */
  nonGithubMergedPrs: number;
  /** Per-lane entries dropped by the display cap. */
  truncatedCount: number;
};

/**
 * One incident and what surrounds it: who is on call, the last deploy before it, the change
 * and CI run behind that deploy, chat about the service, and earlier incidents on it.
 * Gateway: `agents/_lib/oncall-types.ts`.
 */
export type OncallBrief = AgentBriefBase & {
  kind: "oncall";
  query: {
    /** The ABSOLUTE chat-window cutoff, not the lookback duration the caller sent. */
    sinceMs: number;
    nowMs: number;
  };
  selection: OncallSelection;
  /** Never absent: the gateway refuses rather than emit an on-call brief with no incident. */
  incident: OncallIncident;
  otherActiveIncidents: OncallOtherIncident[];
  syncFreshness: OncallSyncFreshness;
  /** Null when the incident carries no PagerDuty service id. */
  onCallNow: OncallOnCallNow | null;
  binding: OncallServiceBinding;
  deployment: OncallDeployment | null;
  change: OncallChange | null;
  ciRun: OncallCiRun | null;
  messages: OncallMessage[];
  priorIncidents: OncallPriorIncident[];
  /** Pre-cap totals — what the window held, not what is listed. */
  counts: OncallCounts;
  /** Per-lane entries dropped by the display cap. */
  truncatedCount: number;
};

/**
 * Engineering health of a service or a team's services: recent change, DORA metrics, feature
 * flags, open incidents and open security findings. Each lane is its value or the reason it could not be computed.
 * Gateway: `agents/_lib/excellence-types.ts`.
 */
export type ExcellenceBrief = AgentBriefBase & {
  kind: "excellence";
  query: {
    service: string | null;
    team: string | null;
    windowDays: number;
  };
  /** The services in scope (declared and catalog-only). */
  services: ExcellenceService[];
  change: ExcellenceLane<{ rows: ExcellenceChangeRow[]; top: string[] }>;
  dora: ExcellenceLane<ExcellenceDoraServiceRow[]>;
  flags: ExcellenceLane<ExcellenceFlagsSummary>;
  incidents: ExcellenceLane<ExcellenceIncidentRow[]>;
  /**
   * Open critical and high security findings per declared service. The gateway fills it only for the
   * owner's local CLI; every other caller gets `{ ok: false, reason }`. Optional because a gateway
   * before 12.11.0 does not send it.
   */
  security?: ExcellenceLane<ExcellenceSecurityRow[]>;
};

/**
 * A person's contribution record over a window, with the evidence behind each count — for a
 * compensation or promotion conversation. Gateway: `agents/_lib/negotiate-types.ts`.
 */
export type NegotiateBrief = AgentBriefBase & {
  kind: "negotiate";
  query: { sinceMs: number };
  subject: NegotiateSubject;
  /** Sources the brief drew on, including whether personal documents were configured. */
  sources: {
    /** True only when a configured entry actually widened the writing lane. */
    personalDocsConfigured: boolean;
    /** The configured entries that matched a personal-capable service. */
    personalDocsRecognised: string[];
    /** Configured entries that matched nothing and so contributed nothing. */
    personalDocsUnrecognised: string[];
    personalDocsConfigKey: string;
  };
  /** Evidence the index cannot supply at all — permanent limits, not gaps in this run. */
  unavailableEvidence: string[];
  /**
   * Each lane is `null` when it failed or never ran (a gap note says why); a value with zero
   * counts means it ran and found nothing. Never collapse the two.
   */
  authoredPrs: NegotiateAuthoredPrs | null;
  reviewedPrs: NegotiateReviewedPrs | null;
  incidents: NegotiateIncidents | null;
  tickets: NegotiateTickets | null;
  ownership: NegotiateOwnership | null;
  decisions: NegotiateDecisions | null;
  writing: NegotiateWriting | null;
};

/**
 * A pre-mortem for an epic: comparable past epics, the risks they suggest, recurring themes,
 * and the watchers proposed to catch those risks. Gateway: `agents/_lib/premortem-types.ts`.
 *
 * **Building this brief writes on the gateway.** Unlike every other brief here, it is not a
 * pure read: it writes a paused `watcher` row and a tombstone per proposed watcher (see
 * `PremortemWatcherProposal.state`), and a `repropose` request first deletes this epic's
 * tombstones. The type itself mutates nothing; requesting the brief does.
 */
export type PremortemBrief = AgentBriefBase & {
  kind: "premortem";
  query: { epicRef: string; serviceOverrides: string[] | null };
  /**
   * Null when the ref names a tracker pre-mortem does not cover; an unresolvable ref of a
   * supported tracker is an error instead.
   */
  epic: PremortemEpicView | null;
  /** `serviceOverrides` verbatim when given, else the services derived from the epic. */
  services: string[];
  cohort: PremortemCohortResult;
  /** Empty when `services` is empty or the cohort has no members — never a fallback cohort. */
  risks: PremortemRisk[];
  themes: PremortemTheme[];
  watchers: PremortemWatcherProposal[];
};

export type AgentBrief =
  | ExpertBrief
  | ImpactBrief
  | CatchupBrief
  | GhostBrief
  | ConflictBrief
  | HuddleBrief
  | JanitorBrief
  | PreflightBrief
  | WhyBrief
  | GlossaryBrief
  | DecisionsBrief
  | OwnershipBrief
  | ChangelogBrief
  | StandupBrief
  | OncallBrief
  | ExcellenceBrief
  | NegotiateBrief
  | PremortemBrief;

/**
 * `agents.whyPeek` result — a synchronous one-line answer, NOT a brief.
 * Deliberately not part of `AgentBrief`: it carries no `AgentBriefBase` fields
 * and no gap notes.
 */
export type WhyPeek = {
  subject: { repoRoot: string; filePath: string; lineNo: number } | null;
  author: string | null;
  authorEmail: string | null;
  commitSha: string | null;
  committedAt: number | null;
  commitSubject: string | null;
  pr: { number: number | null; title: string; url: string | null } | null;
  ticket: { key: string; title: string; url: string | null } | null;
  hasMore: boolean;
};

/** The payload of a `<agent>.briefReady` notification. */
export type BriefReadyPayload<B extends AgentBrief> = {
  sessionId: string;
  brief: string;
  findings: B;
  /**
   * Whether `brief`'s markdown came from a local-LLM rewrite or is the
   * deterministic render, and — when a rewrite was attempted but its output
   * was not used — why it was discarded. Read this to answer "why is my
   * brief still deterministic?".
   */
  synthesis: SynthesisProvenance;
};

/** Agent name → its brief type. */
export type BriefFor<A extends AgentName> = {
  expert: ExpertBrief;
  impact: ImpactBrief;
  catchup: CatchupBrief;
  ghost: GhostBrief;
  conflicts: ConflictBrief;
  huddle: HuddleBrief;
  janitor: JanitorBrief;
  preflight: PreflightBrief;
  why: WhyBrief;
  glossary: GlossaryBrief;
  decisions: DecisionsBrief;
  ownership: OwnershipBrief;
  changelog: ChangelogBrief;
  standup: StandupBrief;
  oncall: OncallBrief;
  excellence: ExcellenceBrief;
  negotiate: NegotiateBrief;
  premortem: PremortemBrief;
}[A];
