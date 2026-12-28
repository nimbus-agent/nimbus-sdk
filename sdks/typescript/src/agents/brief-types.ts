/** @moduleStability stable */

/** Shared agent-brief type building blocks — identical across gateway and CLI. */

export type { AgentBriefBase, Evidence, GapCategory, GapNote } from "./brief-types/base.js";
export type {
  ExcellenceChangeRow,
  ExcellenceDoraMetricRow,
  ExcellenceDoraServiceRow,
  ExcellenceFlagsSummary,
  ExcellenceIncidentRow,
  ExcellenceLane,
  ExcellenceSecurityRow,
  ExcellenceService,
} from "./brief-types/excellence.js";
export type {
  CatchupItem,
  CatchupSection,
  ConflictType,
  ExpertFinding,
  ImpactFinding,
  JanitorPeerTouch,
  PreflightDownstream,
} from "./brief-types/findings.js";
export type {
  DecisionEvidence,
  DecisionsEntry,
  DecisionsExplainTerm,
  EvidenceKind,
  ExtractionSource,
  GlossaryDefinitionSource,
  GlossaryEntry,
  GlossaryMatchedVia,
  GlossarySourceRef,
  ServiceMatchRoute,
} from "./brief-types/knowledge.js";
export type {
  NegotiateAgentActions,
  NegotiateAuthoredPrs,
  NegotiateCoverage,
  NegotiateDecisions,
  NegotiateEvidence,
  NegotiateEvidenceRef,
  NegotiateIncidents,
  NegotiateOwnership,
  NegotiateReviewedPrs,
  NegotiateSubject,
  NegotiateTickets,
  NegotiateWriting,
} from "./brief-types/negotiate.js";
export type {
  OncallChange,
  OncallCiRun,
  OncallCounts,
  OncallDeployment,
  OncallIncident,
  OncallMessage,
  OncallNowShift,
  OncallOnCallNow,
  OncallOtherIncident,
  OncallPriorIncident,
  OncallSelection,
  OncallServiceBinding,
  OncallSyncFreshness,
} from "./brief-types/oncall.js";
export type {
  PremortemCohortCandidate,
  PremortemCohortResult,
  PremortemEpicView,
  PremortemProposalRiskKind,
  PremortemRisk,
  PremortemRiskKind,
  PremortemTheme,
  PremortemWatcherProposal,
} from "./brief-types/premortem.js";
export type {
  CatalogServiceSource,
  CatalogSourced,
  OwnershipCodeownersAnswer,
  OwnershipCoverage,
  OwnershipOwner,
  OwnershipServiceAnswer,
  OwnershipTargetView,
} from "./brief-types/service-catalog.js";
export type {
  ChangelogCounts,
  ChangelogRow,
  SelfPersonSource,
  StandupCounts,
  StandupGithubAccount,
  StandupIdentity,
  StandupReviewedPr,
  StandupRow,
  StandupTimeBasis,
} from "./brief-types/status-reports.js";
export type {
  NimbusPersonaToml,
  PersonaTone,
  PersonaVoice,
  SynthesisDiscardReason,
  SynthesisProvenance,
} from "./brief-types/synthesis.js";
export type {
  WhyChangeSubject,
  WhyFinding,
  WhyItemSubject,
  WhyLane,
  WhySubject,
} from "./brief-types/why.js";
