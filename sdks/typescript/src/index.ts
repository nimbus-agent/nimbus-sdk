/**
 * @nimbus-dev/sdk — Plugin API v1 (stable baseline)
 * MIT License
 *
 * Typed scaffolding for building Nimbus extensions (MCP connectors).
 * See CHANGELOG.md for the stable surface guarantee.
 */

export { AGENT_KIND, AGENT_NAMES, type AgentName } from "./agents/agent-names.js";
export type {
  AgentBrief,
  BriefFor,
  BriefReadyPayload,
  CatchupBrief,
  ChangelogBrief,
  ConflictBrief,
  ConflictFinding,
  DecisionsBrief,
  ExcellenceBrief,
  ExpertBrief,
  ExpertiseRank,
  FederatedItemLite,
  GhostBrief,
  GhostFinding,
  GlossaryBrief,
  HuddleBrief,
  HuddleContribution,
  ImpactBrief,
  ImpactCategory,
  JanitorBrief,
  NegotiateBrief,
  OncallBrief,
  OwnershipBrief,
  PreflightBrief,
  PremortemBrief,
  StandupBrief,
  WhyBrief,
  WhyPeek,
} from "./agents/brief-composites.js";
export {
  BRIEF_GUARDS,
  isCatchupBrief,
  isChangelogBrief,
  isConflictBrief,
  isDecisionsBrief,
  isExcellenceBrief,
  isExpertBrief,
  isGhostBrief,
  isGlossaryBrief,
  isHuddleBrief,
  isImpactBrief,
  isJanitorBrief,
  isNegotiateBrief,
  isOncallBrief,
  isOwnershipBrief,
  isPreflightBrief,
  isPremortemBrief,
  isStandupBrief,
  isWhyBrief,
} from "./agents/brief-guards.js";
export type {
  AgentBriefBase,
  CatalogServiceSource,
  CatalogSourced,
  CatchupItem,
  CatchupSection,
  ChangelogCounts,
  ChangelogRow,
  ConflictType,
  DecisionEvidence,
  DecisionsEntry,
  DecisionsExplainTerm,
  Evidence,
  EvidenceKind,
  ExcellenceChangeRow,
  ExcellenceDoraMetricRow,
  ExcellenceDoraServiceRow,
  ExcellenceFlagsSummary,
  ExcellenceIncidentRow,
  ExcellenceLane,
  ExcellenceSecurityRow,
  ExcellenceService,
  ExpertFinding,
  ExtractionSource,
  GapCategory,
  GapNote,
  GlossaryDefinitionSource,
  GlossaryEntry,
  GlossaryMatchedVia,
  GlossarySourceRef,
  ImpactFinding,
  JanitorPeerTouch,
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
  NimbusPersonaToml,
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
  OwnershipCodeownersAnswer,
  OwnershipCoverage,
  OwnershipOwner,
  OwnershipServiceAnswer,
  OwnershipTargetView,
  PersonaTone,
  PersonaVoice,
  PreflightDownstream,
  PremortemCohortCandidate,
  PremortemCohortResult,
  PremortemEpicView,
  PremortemProposalRiskKind,
  PremortemRisk,
  PremortemRiskKind,
  PremortemTheme,
  PremortemWatcherProposal,
  SelfPersonSource,
  ServiceMatchRoute,
  StandupCounts,
  StandupGithubAccount,
  StandupIdentity,
  StandupReviewedPr,
  StandupRow,
  StandupTimeBasis,
  SynthesisDiscardReason,
  SynthesisProvenance,
  WhyChangeSubject,
  WhyFinding,
  WhyItemSubject,
  WhyLane,
  WhySubject,
} from "./agents/brief-types.js";
export { createBriefGuard } from "./agents/guard-factory.js";
export type { AuditEmit, AuditLogger } from "./audit-logger.js";
export { createScopedAuditLogger } from "./audit-logger.js";
export {
  assertNoRowDataTools,
  ExtensionContractError,
  findRowDataTools,
  type ManifestViolation,
  ROW_DATA_TOOL_SEGMENTS,
  type RowDataToolCandidate,
  type RowDataViolation,
  runContractTests,
  validateManifest,
} from "./contract-tests.js";
export {
  CONTRACT_HANDSHAKE_EXIT,
  CONTRACT_VERSIONS,
  type ContractNegotiationResult,
  declaredVersionsMatch,
  manifestContractVersions,
  negotiateContractVersion,
} from "./contract-version.js";
export {
  type AppStoreConnectJwtParams,
  signAppStoreConnectJwt,
} from "./crypto/app-store-connect-jwt.js";
export {
  canonicalize,
  canonicalizeManifest,
  ManifestNestedTooDeep,
  NonIntegerNumberInManifest,
  UnsupportedManifestValueType,
} from "./crypto/canonical-json.js";
export { base64UrlJson, type SignJwtOptions, signJwt } from "./crypto/jwt.js";
export {
  type FetchLike,
  type GoogleServiceAccount,
  mintGoogleAccessToken,
  parseServiceAccountJson,
  signServiceAccountAssertion,
} from "./crypto/service-account-token.js";
export type { SignatureDisableReason } from "./crypto/verify-signature.js";
export {
  decodeBase64,
  encodeBase64,
  errorToHardDisableReason,
  generateEd25519Keypair,
  PublisherKeyMismatch,
  SignatureInvalid,
  SignatureInvalidFormat,
  signManifest,
  verifyManifestSignature,
} from "./crypto/verify-signature.js";
export type { DataColumn, ParquetMetadataLike } from "./data-profile/index.js";
export {
  firstLineAndRows,
  jsKind,
  parquetColumnsFromMetadata,
  parseCsvHeader,
  parseJsonColumns,
  parseJsonlColumns,
} from "./data-profile/index.js";
export {
  CHANNEL_MARKER_FILENAME,
  channelUpgradeHint,
  type DistributionChannel,
  type ResolveChannelOptions,
  resolveDistributionChannel,
} from "./distribution-channel.js";
export type { FluxKindEntry } from "./flux-cd/index.js";
export { FLUX_KINDS, trimTrailingSlash } from "./flux-cd/index.js";
export type { HitlRequest } from "./hitl-request.js";
export { isHitlRequest } from "./hitl-request.js";
export {
  type BuildEventInput,
  buildVEvent,
  type ParsedEvent,
  parseICalendar,
} from "./icalendar.js";
export type { KnownItemType } from "./item-types.js";
export { isKnownItemType, KNOWN_ITEM_TYPES } from "./item-types.js";
export {
  asRecord,
  asString,
  buildGetRequest,
  buildListRequest,
  buildSearchRequest,
  CORE_CAPABILITY,
  capPreview,
  EMAIL_PROPERTIES,
  extractAttachments,
  extractEmailList,
  formatAddress,
  formatAddresses,
  type JmapAttachmentMeta,
  type JmapEmailView,
  type JmapSession,
  MAIL_CAPABILITY,
  MAX_BODY_VALUE_BYTES,
  methodResponseArgs,
  PREVIEW_MAX_CHARS,
  parseSession,
  previewFor,
  SUBMISSION_CAPABILITY,
  validateApiUrl,
  viewEmail,
} from "./jmap-fastmail/index.js";
export { NimbusExtensionServer } from "./server.js";
export type { StorybookStory } from "./storybook/index.js";
export { parseStorybookIndex } from "./storybook/index.js";
export { MockGateway } from "./testing/index.js";
export type { ExtensionManifest, ItemType, NimbusItem } from "./types.js";
