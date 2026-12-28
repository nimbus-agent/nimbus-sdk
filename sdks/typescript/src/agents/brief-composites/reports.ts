/**
 * The changelog, standup, on-call, excellence, negotiate and pre-mortem briefs.
 *
 * @moduleStability stable
 */

import type {
  AgentBriefBase,
  ChangelogCounts,
  ChangelogRow,
  ExcellenceChangeRow,
  ExcellenceDoraServiceRow,
  ExcellenceFlagsSummary,
  ExcellenceIncidentRow,
  ExcellenceLane,
  ExcellenceSecurityRow,
  ExcellenceService,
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
  PremortemCohortResult,
  PremortemEpicView,
  PremortemRisk,
  PremortemTheme,
  PremortemWatcherProposal,
  StandupCounts,
  StandupIdentity,
  StandupReviewedPr,
  StandupRow,
} from "../brief-types.js";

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
  /**
   * `reviews` by pull request, newest first, grouped before the cap. List these rather than
   * `reviews`: GitHub stores every reply in a review as a review of its own. Optional because
   * 12.24.0 and older gateways do not send it.
   */
  reviewedPrs?: StandupReviewedPr[];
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
  /** How many entries a lane lists at most. Optional: 12.24.0 and older gateways do not send it. */
  perSection?: number;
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
