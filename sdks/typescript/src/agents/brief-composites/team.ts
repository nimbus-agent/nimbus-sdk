/**
 * The expert, impact, catchup, ghost, conflict, huddle, janitor and preflight briefs.
 *
 * @moduleStability stable
 */

import type {
  AgentBriefBase,
  CatchupSection,
  ConflictType,
  ExpertFinding,
  ImpactFinding,
  JanitorPeerTouch,
  PreflightDownstream,
} from "../brief-types.js";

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
