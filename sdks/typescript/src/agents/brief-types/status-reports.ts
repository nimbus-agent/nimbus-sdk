/**
 * The rows and counts of the changelog and standup briefs.
 *
 * @moduleStability stable
 */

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
 *
 * Since 12.21.0 the gateway also sends `"github"`: the account the GitHub connector is signed in
 * as. The type names it from the next major (`docs/DEPRECATION-POLICY.md`).
 */
export type SelfPersonSource = "override" | "git" | "os" | "unresolved";

/** One pull request the owner reviewed in the window, however many reviews it got. */
export type StandupReviewedPr = {
  /** The reviews' item id without the review's own part; a review with another id form keeps its id. */
  key: string;
  title: string;
  url: string | null;
  /** The newest of its reviews. */
  atMs: number;
  reviews: number;
};

/** Pre-cap totals per lane — what the window HELD, never what is listed. */
export type StandupCounts = {
  prsActive: number;
  prsMerged: number;
  reviews: number;
  /** Pull requests those reviews belong to. Optional: 12.24.0 and older gateways do not send it. */
  reviewedPrs?: number;
  ticketsOpened: number;
  incidents: number;
  messages: number;
};

/** The person the GitHub connector is signed in as. */
export type StandupGithubAccount = {
  personId: string;
  displayName: string | null;
  /** Whether its work is in this brief. False when the owner chose one person by hand. */
  counted: boolean;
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
  /** Only when the index holds that account as another person than `personId`. */
  githubAccount?: StandupGithubAccount;
};
