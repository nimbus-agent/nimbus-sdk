/** @moduleStability stable */

/**
 * The built-in agents whose brief SHAPES this SDK models — NOT a capability list.
 *
 * These are the eighteen agents `brief-types` describes, `BRIEF_GUARDS` narrows and
 * `BriefFor<A>` resolves: `expert`, `impact`, `catchup`, `ghost`, `conflicts`, `huddle`,
 * `janitor`, `preflight`, `why`, `glossary`, `decisions`, `ownership`, `changelog`,
 * `standup`, `oncall`, `excellence`, `negotiate` and `premortem`. As of gateway 12.7.4 that
 * is every brief-emitting agent the gateway serves over `agents.*` IPC. The one `agents.*`
 * method it leaves out is `whyPeek`, which answers synchronously with a `WhyPeek` rather than
 * a brief, so it has no brief type, guard or fixture and no place here.
 *
 * The rule for this list is unchanged: a name earns its place only once its brief type, its
 * guard and its guard fixture exist. Lagging the gateway is the intended state whenever it
 * adds an agent, not a bug to be closed by appending names.
 *
 * `premortem` is here although building its brief is not a pure read: the gateway writes a
 * paused `watcher` row and a tombstone per proposed watcher, and a `repropose` request deletes
 * the epic's tombstones first (`PremortemBrief`'s JSDoc says so). Membership is decided by the
 * brief-type/guard/fixture rule, not by purity, and the types here mutate nothing — whether a
 * surface may write is the gateway's call, and a consumer that requests the brief should say
 * so. External reachability does not decide membership either: the gateway keeps
 * `agents.preflight` out of `EXTERNAL_AGENT_NAMES`, and `preflight` is on this list.
 *
 * So do not read this as "the agents Nimbus has", and do not build a picker, a router or a
 * capability list from it — the next agent the gateway ships will be missing from it until a
 * brief type follows. The gateway derives its own roster from its handler map and that is the
 * authority. This SDK cannot import the gateway, so nothing here can detect the gap; this
 * comment is the only protection against it.
 *
 * Its earlier wording — "the nine built-in read-only agents exposed over `agents.*` IPC" —
 * was true when written and went false across five agent additions without anything
 * failing, which is what prompted the first rewrite; "read-only" stopped being true of the
 * list itself when `premortem` joined.
 */
export const AGENT_NAMES = [
  "expert",
  "impact",
  "catchup",
  "ghost",
  "conflicts",
  "huddle",
  "janitor",
  "preflight",
  "why",
  "glossary",
  "decisions",
  "ownership",
  "changelog",
  "standup",
  "oncall",
  "excellence",
  "negotiate",
  "premortem",
] as const;

export type AgentName = (typeof AGENT_NAMES)[number];

/**
 * Agent name → the `kind` discriminant its brief carries.
 *
 * These are NOT interchangeable: the `conflicts` agent emits `kind: "conflict"`
 * (singular). Deriving one from the other rejects every valid conflicts brief.
 */
export const AGENT_KIND = {
  expert: "expert",
  impact: "impact",
  catchup: "catchup",
  ghost: "ghost",
  conflicts: "conflict",
  huddle: "huddle",
  janitor: "janitor",
  preflight: "preflight",
  why: "why",
  glossary: "glossary",
  decisions: "decisions",
  ownership: "ownership",
  changelog: "changelog",
  standup: "standup",
  oncall: "oncall",
  excellence: "excellence",
  negotiate: "negotiate",
  premortem: "premortem",
} as const satisfies Record<AgentName, string>;
