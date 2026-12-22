/**
 * The why, glossary, decisions and ownership briefs.
 *
 * @moduleStability stable
 */

import type {
  AgentBriefBase,
  DecisionsEntry,
  GlossaryEntry,
  GlossaryMatchedVia,
  OwnershipCodeownersAnswer,
  OwnershipCoverage,
  OwnershipServiceAnswer,
  OwnershipTargetView,
  WhyChangeSubject,
  WhyFinding,
  WhyItemSubject,
  WhySubject,
} from "../brief-types.js";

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
