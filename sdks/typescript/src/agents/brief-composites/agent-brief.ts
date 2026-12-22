/**
 * The union of every brief, and the shapes that carry or select one.
 *
 * @moduleStability stable
 */

import type { AgentName } from "../agent-names.js";
import type { SynthesisProvenance } from "../brief-types.js";
import type { DecisionsBrief, GlossaryBrief, OwnershipBrief, WhyBrief } from "./knowledge.js";
import type {
  ChangelogBrief,
  ExcellenceBrief,
  NegotiateBrief,
  OncallBrief,
  PremortemBrief,
  StandupBrief,
} from "./reports.js";
import type {
  CatchupBrief,
  ConflictBrief,
  ExpertBrief,
  GhostBrief,
  HuddleBrief,
  ImpactBrief,
  JanitorBrief,
  PreflightBrief,
} from "./team.js";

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
