/**
 * Glossary entries and decision records.
 *
 * @moduleStability stable
 */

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
