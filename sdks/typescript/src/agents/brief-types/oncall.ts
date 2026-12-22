/**
 * The incident, its surroundings and who is on call.
 *
 * @moduleStability stable
 */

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
