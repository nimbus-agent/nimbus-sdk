/** @moduleStability stable */

/** Shared agent-brief type building blocks — identical across gateway and CLI. */

export type Evidence = {
  itemId: string;
  type:
    | "pr_authored"
    | "pr_reviewed"
    | "issue_opened"
    | "issue_resolved"
    | "incident_resolved"
    | "commit_authored"
    | "chat_mention"
    | "chat_post";
  serviceId: string;
  title: string;
  modifiedAt: number;
  weight: number;
};

export type GapCategory =
  | "missing_entity_type"
  | "missing_relation_emit"
  | "missing_connector"
  | "missing_user_identity"
  | "empty_index";

export type GapNote = {
  category: GapCategory;
  detail: string;
  remediation?: string;
};

export type AgentBriefBase = {
  agentVersion: 1;
  generatedAt: number;
  latencyMs: number;
  gaps: GapNote[];
};

export type ExpertFinding = {
  personId: string;
  displayName: string;
  evidence: Evidence[];
  score: number;
  confidence: "high" | "medium" | "low";
};

export type ImpactFinding = {
  category: "service" | "pipeline" | "dashboard" | "oncall_rotation" | "downstream_repo";
  affectedItemId: string;
  affectedTitle: string;
  serviceId: string;
  hops: number;
  pathSummary: string;
};

export type CatchupItem = {
  itemId: string;
  title: string;
  modifiedAt: number;
  relevanceScore: number;
  relevanceReasons: string[];
};

export type CatchupSection = {
  serviceId: string;
  totalItemsInWindow: number;
  items: CatchupItem[];
};

export type JanitorPeerTouch = {
  peerId: string;
  who: string | null;
  lastSeenDaysAgo: number | null;
};

export type PreflightDownstream = {
  peerId: string;
  who: string | null;
  status: "pass" | "fail" | "declined" | "not_configured";
  summary: string;
};

export type ConflictType = "open_pr" | "assigned_ticket" | "recent_commit" | "open_branch";

export type WhyLane =
  | "authorship"
  | "pull_request"
  | "ticket"
  | "discussion"
  | "driver"
  | "downstream";

export type WhyFinding = {
  lane: WhyLane;
  title: string;
  detail: string;
  url: string | null;
  occurredAt: number | null;
  entityId: string | null;
};

export type WhySubject = {
  repoRoot: string;
  filePath: string;
  lineNo: number | null;
  symbol: string | null;
};

/**
 * The subject of a `why` brief asked about a whole change (a pull request, or
 * merge request) rather than a line.
 *
 * Present only when the caller supplied `prUrl`; `WhySubject` (a file, a line, a
 * symbol) is untouched and remains what a `ref`-shaped call resolves to. The two
 * are alternatives, not a union: `subject` is null on this arm, and a consumer
 * that never sends `prUrl` never receives a brief carrying this field.
 */
/**
 * The subject of a `why` brief asked about an indexed item that is **not** a
 * pull request — a Jira or Linear issue, a PagerDuty incident.
 *
 * Present only when the caller supplied `itemUrl`; `subject` and `changeSubject`
 * are null on that arm. A third type rather than a widened `WhyChangeSubject`:
 * that one is published `stable` and carries a non-null `repo`, which an issue
 * does not have, so widening it would break every consumer reading `repo` as a
 * string. One optional subject field per arm is the shape `WhyBrief` already
 * established — see its `changeSubject`.
 */
export type WhyItemSubject = {
  /**
   * Opaque index item primary key — `"<service>:<externalId>"`. Do not parse it;
   * `service` and `type` below are published precisely so you do not have to.
   */
  itemId: string;
  /** `graph_entity.id` of the entity the lanes were answered from. */
  entityId: string;
  /** Null when the indexed item carried no number — an incident usually has none. */
  number: number | null;
  /**
   * Null when the indexed item carried none. The gateway resolves this from
   * `ResolveCandidate.url`, which is itself nullable — a non-null type here
   * would force it to substitute the URL it was *asked* with for the one the
   * item *has*, which is a fabricated field inside a subject.
   */
  url: string | null;
  title: string;
  /** Epoch ms, as the source reports it. Null when the item carried none. */
  modifiedAt: number | null;
  /** The connector that indexed it — `"jira"`, `"linear"`, `"pagerduty"`. */
  service: string;
  /** The indexed item type, for a badge — `"issue"`, `"incident"`. */
  type: string;
};

export type WhyChangeSubject = {
  /**
   * Opaque index item primary key — `"<service>:<externalId>"`, where the external id is
   * connector-defined (`"github:acme/web#482"`, `"gitlab:group/project!482"`). Do not parse
   * it; ask the index.
   */
  itemId: string;
  /** `graph_entity.id` of the `pr` entity the lanes were answered from. */
  entityId: string;
  /** `"acme/web"` — the repo path as the connector indexed it. */
  repo: string;
  /** Null when the indexed item carried no number (a forge or connector that omits it). */
  number: number | null;
  url: string;
  title: string;
  /** Epoch ms, as the source reports it. Null when the item carried none. */
  modifiedAt: number | null;
};

/** How a queried term was resolved; `null` when nothing matched. */
export type GlossaryMatchedVia = "exact" | "synonym" | null;

/** Where a term's definition came from. `null` when it has none yet. */
export type GlossaryDefinitionSource = "llm" | "snippet" | "manual" | "agent";

export type GlossarySourceRef = {
  itemId: string;
  title: string;
  /** The only URL in the glossary tree. Null when the indexed item carried none. */
  url: string | null;
  service: string;
  modifiedAt: number;
};

export type GlossaryEntry = {
  term: string;
  definition: string | null;
  definitionSource: GlossaryDefinitionSource | null;
  docFreq: number;
  /**
   * The value the list is ORDERED by. Published because it is rendered: the
   * gateway records that showing only `docFreq` while sorting on this made the
   * visible number contradict the visible order.
   */
  score: number;
  serviceSpread: number;
  firstSeenAt: number;
  lastSeenAt: number;
  topSources: GlossarySourceRef[];
  synonyms: string[];
  nearMisses: string[];
};

export type EvidenceKind = "source" | "pr" | "commit" | "migration" | "iac" | "adr";

/** How the decision was extracted from its source. */
export type ExtractionSource = "llm" | "snippet" | "agent";

/** Which `--service` route matched, when a service filter applied. */
export type ServiceMatchRoute = "repo" | "ticket-key";

export type DecisionEvidence = {
  kind: EvidenceKind;
  entityId: string | null;
  itemId: string | null;
  label: string;
  /** The only URL in the decisions tree. */
  url: string | null;
  occurredAt: number | null;
};

export type DecisionsExplainTerm = {
  term: string;
  value: number;
  detail: string;
};

export type DecisionsEntry = {
  id: string;
  statement: string;
  rationale: string | null;
  alternatives: string[];
  confidence: number;
  decidedAt: number;
  hasAdr: boolean;
  extractionSource: ExtractionSource | null;
  evidence: DecisionEvidence[];
  /**
   * Populated only when the caller asked for it; otherwise empty. Published
   * because it is on the wire — a type that omits it would describe less than
   * the payload.
   */
  explain: DecisionsExplainTerm[];
  matchedVia: ServiceMatchRoute | null;
};

export type OwnershipOwner = {
  externalId: string;
  label: string;
  /** The edge weight: this owner's recency-weighted share of the target, 0..1. */
  share: number;
  /** False when the id is the `git:<email>` fallback — no person row matched. */
  resolved: boolean;
};

/**
 * Diagnostics from the ownership pass. Published because `OwnershipBrief`
 * carries it, not because a reader is expected to render it.
 */
export type OwnershipCoverage = {
  lastPassAt: number | null;
  lastDurationMs: number;
  rootsTotal: number;
  rootsCovered: number;
  rootsWithRemote: number;
  filesCovered: number;
  filesExcluded: number;
  servicesBound: number;
  ownersEmitted: number;
  entitiesReaped: number;
};

/** One ranked target — the requested path, its parent directory, or a service. */
export type OwnershipTargetView = {
  kind: "source_file" | "directory" | "service";
  /** What to print: the root-relative path, `(repository root)`, or the service id. */
  displayPath: string;
  owners: OwnershipOwner[];
  /**
   * `null` means NOT RECORDED — never "no truncation". Rows written before the
   * floor/cap split carry no `ownersAboveFloor`, and their `truncated` boolean
   * conflated two different facts, so it is discarded rather than reported.
   */
  ownerCount: number | null;
  ownersAboveFloor: number | null;
  truncated: boolean | null;
};

/**
 * The service a path's root (or the requested service) rolls up to. Gateway:
 * `servicecatalog/file-owner-lookup.ts` (`ServiceAnswer`).
 *
 * Either one service with its owners, or several ids when the root's repository is bound to
 * more than one — the gateway never picks the first. `owners` is optional because a gateway
 * from before the CODEOWNERS answer (Nimbus #2270) sent `{ id }` alone.
 */
export type OwnershipServiceAnswer =
  | { id: string; owners?: CatalogSourced<string>[] }
  | { ambiguous: string[] };

/**
 * A path's CODEOWNERS answer. Gateway: `servicecatalog/file-owner-lookup.ts`
 * (`CodeownersAnswer`). Only `found` names owners; every other status says why there are none,
 * and none of them means "unowned" except `no_match`.
 */
export type OwnershipCodeownersAnswer =
  | {
      status: "found";
      owners: string[];
      file: string;
      /** The deciding rule's line. */
      line: number;
      /** Every contributing section's rule line, in section order (one entry for GitHub). */
      lines: number[];
    }
  | { status: "no_match"; file: string }
  | { status: "fetch_failed"; detail: string }
  | { status: "no_file" | "not_fetched" | "not_bound" | "unsupported_provider" | "no_repo" };

export type PersonaTone = "neutral" | "terse" | "formal" | "casual" | "verbose";
export type PersonaVoice = "neutral" | "opinionated" | "collective";

/** The resolved `[persona]` block in force when a brief was synthesized. */
export type NimbusPersonaToml = { tone: PersonaTone; voice: PersonaVoice };

/** Every reason a synthesis attempt can be discarded once a runner was invoked. */
export type SynthesisDiscardReason =
  | "timeout"
  | "contract_violation"
  | "egress_append_failed"
  | "provider_error"
  | "empty_result"
  | "unchanged"
  | "no_lead";

/**
 * Why a synthesized rewrite was — or was not — used.
 *
 * `remote` exists ONLY on the `used: true` arm: it is the local/remote bit, and
 * asking for it on either other arm is asking about a call that produced no text
 * anybody read. `detail` is redacted upstream before it reaches this type.
 */
export type SynthesisProvenance =
  | {
      attempted: false;
      reason:
        | "disabled"
        | "no_eligible_provider"
        | "reserved_extraction_failed"
        | "nothing_to_rewrite";
    }
  | { attempted: true; used: true; model: string; remote: boolean; persona?: NimbusPersonaToml }
  | {
      attempted: true;
      used: false;
      reason: SynthesisDiscardReason;
      violations?: string[];
      detail?: string;
      persona?: NimbusPersonaToml;
    };

// --- changelog -------------------------------------------------------------
// Gateway: `agents/_lib/changelog-types.ts`, `agents/changelog-queries.ts`.

/** One changelog entry, with where its timestamp came from. */
export type ChangelogRow = {
  id: string;
  service: string;
  title: string;
  url: string | null;
  atMs: number;
  /** `event` = a dedicated event field; `index` = `item.modified_at`, which can be misplaced. */
  timeSource: "event" | "index";
};

/**
 * How many entries the WINDOW held, per category — complete, never the number listed.
 *
 * The lists on `ChangelogBrief` are capped; these counts are not, so a category's truncation
 * is `counts.mergedPrs - mergedPrs.length`. Do not read a count as "shown".
 */
export type ChangelogCounts = {
  mergedPrs: number;
  deployments: number;
  incidentsOpened: number;
  incidentsResolved: number;
};

// --- standup ---------------------------------------------------------------
// Gateway: `agents/_lib/standup-types.ts`, `agents/standup-queries.ts`,
// `agents/_lib/standup-time-basis.ts`, `agents/_lib/self-person.ts`.

/**
 * Where a standup entry's timestamp came from, and so whether it can sit in the wrong window.
 *
 * - `event_field` — a dedicated event timestamp in connector metadata. Cannot be misplaced.
 * - `event_column` — `item.modified_at` on a row written once per event. Cannot be misplaced
 *   in practice.
 * - `last_touch` — `item.modified_at` on a mutable row: when the index last wrote it. CAN be
 *   misplaced.
 */
export type StandupTimeBasis = "event_field" | "event_column" | "last_touch";

export type StandupRow = {
  id: string;
  service: string;
  title: string;
  url: string | null;
  atMs: number;
  timeBasis: StandupTimeBasis;
};

/**
 * How the local user was resolved. `unresolved` is the resolver's, and is never on a
 * `StandupBrief`: the gateway refuses rather than build a standup about nobody.
 */
export type SelfPersonSource = "override" | "git" | "os" | "unresolved";

/** Pre-cap totals per lane — what the window HELD, never what is listed. */
export type StandupCounts = {
  prsActive: number;
  prsMerged: number;
  reviews: number;
  ticketsOpened: number;
  incidents: number;
  messages: number;
};

/**
 * Who this standup is about, and how that was decided. `source` says how much to trust an
 * empty section: `git` is strong, `os` is a heuristic, `override` was never checked at all.
 */
export type StandupIdentity = {
  personId: string;
  source: SelfPersonSource;
  /** Null when no `person` row carries a name for this id. */
  displayName: string | null;
  /** Whether a `person` row exists for `personId` at all — not derivable from `displayName`. */
  personRowExists: boolean;
};

// --- oncall ----------------------------------------------------------------
// Gateway: `agents/_lib/oncall-types.ts`.

/**
 * The incident an on-call brief is about, as the index holds it. Every field but `id` and
 * `title` is nullable because the PagerDuty connector writes them conditionally.
 */
export type OncallIncident = {
  id: string;
  title: string;
  url: string | null;
  /** As PagerDuty last reported it TO THE INDEX — read `OncallSyncFreshness` before trusting it. */
  status: string | null;
  /** PagerDuty's priority name (`P1`, `SEV2`, …); null when the incident carried none. */
  severity: string | null;
  urgency: string | null;
  openedAtMs: number | null;
  pagerdutyServiceId: string | null;
  assigneeEmails: string[];
};

/** An active incident the brief did NOT choose; `id` is what `--incident` takes. */
export type OncallOtherIncident = {
  id: string;
  title: string;
  openedAtMs: number | null;
};

/** How stale the PagerDuty index is — it qualifies the incident selection itself. */
export type OncallSyncFreshness = {
  lastSyncMs: number | null;
  /** `now - lastSyncMs`, or null when there is no sync time. */
  ageMs: number | null;
  /**
   * Why `lastSyncMs` is absent; null when present. `no_sync_record` = never scheduled;
   * `never_synced` = scheduled but no run has completed.
   */
  reason: "no_sync_record" | "never_synced" | null;
};

/**
 * The deployment that most recently started before the incident opened, on its service.
 * Temporal correlation, never causation.
 */
export type OncallDeployment = {
  id: string;
  title: string;
  url: string | null;
  provider: string;
  environment: string;
  sha: string;
  ref: string;
  startedAtMs: number;
  finishedAtMs: number | null;
  conclusion: string;
  workflowUrl: string | null;
  ciRunExternalId: string | null;
};

/**
 * The pull request merged into `OncallDeployment`, matched on merge SHA (GitHub only). The
 * three counts are a diffstat, never a diff.
 */
export type OncallChange = {
  id: string;
  title: string;
  url: string | null;
  service: string;
  mergedAtMs: number | null;
  additions: number | null;
  deletions: number | null;
  changedFiles: number | null;
};

/** The CI run behind `OncallDeployment`. */
export type OncallCiRun = {
  id: string;
  title: string;
  url: string | null;
  service: string;
  conclusion: string | null;
  atMs: number;
};

/** A chat message naming the affected service inside the window. */
export type OncallMessage = {
  id: string;
  service: string;
  title: string;
  url: string | null;
  atMs: number;
};

/** An earlier incident on the same PagerDuty service. Carries no resolution narrative. */
export type OncallPriorIncident = {
  id: string;
  title: string;
  url: string | null;
  openedAtMs: number | null;
  /** Null while open, AND for a resolved row written before the key existed — see `closed`. */
  resolvedAtMs: number | null;
  /** Whether the status reads resolved (or any non-active state). */
  closed: boolean;
  resolvedByEmail: string | null;
};

/** Pre-cap totals per lane — what the window HELD, never what is listed. */
export type OncallCounts = {
  messages: number;
  priorIncidents: number;
};

/**
 * How the incident was chosen: `explicit` (the caller named it), `auto_assigned` (from
 * incidents assigned to the resolved owner) or `auto_service` (from every active incident on
 * the named service, whoever is assigned).
 */
export type OncallSelection = "explicit" | "auto_assigned" | "auto_service";

/**
 * Whether the incident's PagerDuty service maps to a configured Nimbus service. With no
 * mapping, the deployment, change and CI lanes are structurally empty.
 */
export type OncallServiceBinding = {
  nimbusServiceId: string | null;
  pagerdutyServiceId: string | null;
};

/** One current or upcoming on-call shift covering the incident's service. */
export type OncallNowShift = {
  userName: string;
  scheduleName: string | null;
  policyName: string | null;
  level: number | null;
  /** Null for a Jira Service Management shift, which carries no times. */
  endMs: number | null;
  isMe: boolean;
  source: "pagerduty" | "jsm";
};

/**
 * Who is on call for the incident's service, from indexed shifts. `no_data` (no shift indexed)
 * and `no_match` (none covers this service) are explicit — an empty list is not "nobody".
 */
export type OncallOnCallNow = {
  status: "ok" | "none_on_call" | "no_match" | "no_data";
  asOfMs: number;
  shifts: OncallNowShift[];
  /** The next shifts after now (at most 3), for `none_on_call`. */
  next: OncallNowShift[];
  sources: { source: "pagerduty" | "jsm"; oldestFetchedMs: number | null; stale: boolean }[];
  /** The query's completeness warnings, shown with the result. */
  gaps: string[];
};

// --- excellence ------------------------------------------------------------
// Gateway: `agents/_lib/excellence-types.ts`, `servicecatalog/service-view.ts`.
// The gateway's generic names (`Lane`, `ChangeRow`, `DoraMetricRow`, `DoraServiceRow`,
// `FlagsSummary`, `IncidentRow`) carry an `Excellence` prefix here, and `Sourced` /
// `ServiceSource` a `Catalog` one, because this package exports one flat namespace.

/** Where a service-catalog fact came from. Shared by `excellence` and `ownership`. */
export type CatalogServiceSource = "nimbus.toml" | "backstage" | "catalog-info" | "CODEOWNERS";

/** A value with the catalog source that supplied it. */
export type CatalogSourced<T> = { value: T; source: CatalogServiceSource };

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

// --- negotiate -------------------------------------------------------------
// Gateway: `agents/_lib/negotiate-types.ts`.

export type NegotiateSubject = {
  personId: string | null;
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
  /** Present only for a Linear project; absent means a Jira epic. */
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
