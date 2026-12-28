# Public API surface

<!-- GENERATED FILE — do not edit by hand.
     Regenerate with `bun run build && bun run api:surface`.
     A diff in this file is a change to the published contract and must carry the
     matching semver bump — see docs/ROADMAP.md#7-versioning--compatibility. -->

Every export of every `exports` entry point in `package.json`, as emitted to `dist/`.

## `.`

238 exports.

### `AGENT_KIND`

**Stability:** stable

From `./agents/agent-names.js`.

```ts
export declare const AGENT_KIND: {
    readonly expert: "expert";
    readonly impact: "impact";
    readonly catchup: "catchup";
    readonly ghost: "ghost";
    readonly conflicts: "conflict";
    readonly huddle: "huddle";
    readonly janitor: "janitor";
    readonly preflight: "preflight";
    readonly why: "why";
    readonly glossary: "glossary";
    readonly decisions: "decisions";
    readonly ownership: "ownership";
    readonly changelog: "changelog";
    readonly standup: "standup";
    readonly oncall: "oncall";
    readonly excellence: "excellence";
    readonly negotiate: "negotiate";
    readonly premortem: "premortem";
};
```

### `AGENT_NAMES`

**Stability:** stable

From `./agents/agent-names.js`.

```ts
export declare const AGENT_NAMES: readonly ["expert", "impact", "catchup", "ghost", "conflicts", "huddle", "janitor", "preflight", "why", "glossary", "decisions", "ownership", "changelog", "standup", "oncall", "excellence", "negotiate", "premortem"];
```

### `AgentBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type AgentBrief = ExpertBrief | ImpactBrief | CatchupBrief | GhostBrief | ConflictBrief | HuddleBrief | JanitorBrief | PreflightBrief | WhyBrief | GlossaryBrief | DecisionsBrief | OwnershipBrief | ChangelogBrief | StandupBrief | OncallBrief | ExcellenceBrief | NegotiateBrief | PremortemBrief;
```

### `AgentBriefBase` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type AgentBriefBase = {
    agentVersion: 1;
    generatedAt: number;
    latencyMs: number;
    gaps: GapNote[];
};
```

### `AgentName` *(type-only)*

**Stability:** stable

From `./agents/agent-names.js`.

```ts
export type AgentName = (typeof AGENT_NAMES)[number];
```

### `AppStoreConnectJwtParams` *(type-only)*

**Stability:** stable

From `./crypto/app-store-connect-jwt.js`.

```ts
export interface AppStoreConnectJwtParams {
    readonly issuerId: string;
    readonly keyId: string;

    readonly privateKeyPem: string;
}
```

### `AuditEmit` *(type-only)*

**Deprecated:** since 1.16.0 — use `DiagnosticEmit` from `@nimbus-dev/sdk/diagnostics` (the callback `createEmitter` consumes) instead. May be removed in 2.0.0.

**Stability:** stable

From `./audit-logger.js`.

```ts
export type AuditEmit = (action: string, payload: Record<string, unknown>) => Promise<void>;
```

### `AuditLogger` *(type-only)*

**Deprecated:** since 1.16.0 — use `DiagnosticEmitter` from `@nimbus-dev/sdk/diagnostics` instead. May be removed in 2.0.0.

**Stability:** stable

From `./audit-logger.js`.

```ts
export interface AuditLogger {
    log(action: string, payload: Record<string, unknown>): Promise<void>;
}
```

### `BRIEF_GUARDS`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const BRIEF_GUARDS: {
    [A in AgentName]: (x: unknown) => boolean;
};
```

### `BriefFor` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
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
```

### `BriefReadyPayload` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type BriefReadyPayload<B extends AgentBrief> = {
    sessionId: string;
    brief: string;
    findings: B;

    synthesis: SynthesisProvenance;
};
```

### `BuildEventInput` *(type-only)*

**Stability:** frozen

From `./icalendar.js`.

```ts
export interface BuildEventInput {
    readonly uid: string;
    readonly summary: string;
    readonly start: string;
    readonly end: string;
    readonly description?: string;
    readonly location?: string;
    readonly attendees?: readonly string[];
}
```

### `CHANNEL_MARKER_FILENAME`

**Stability:** frozen

From `./distribution-channel.js`.

```ts
export declare const CHANNEL_MARKER_FILENAME = "nimbus-channel";
```

### `CONTRACT_HANDSHAKE_EXIT`

**Stability:** frozen

From `./contract-version.js`.

```ts
export declare const CONTRACT_HANDSHAKE_EXIT = 20;
```

### `CONTRACT_VERSIONS`

**Stability:** frozen

From `./contract-version.js`.

```ts
export declare const CONTRACT_VERSIONS: readonly string[];
```

### `CORE_CAPABILITY`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare const CORE_CAPABILITY = "urn:ietf:params:jmap:core";
```

### `CatalogServiceSource` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type CatalogServiceSource = "nimbus.toml" | "backstage" | "catalog-info" | "CODEOWNERS";
```

### `CatalogSourced` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type CatalogSourced<T> = {
    value: T;
    source: CatalogServiceSource;
};
```

### `CatchupBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type CatchupBrief = AgentBriefBase & {
    kind: "catchup";
    query: {
        sinceMs: number;
    };
    selfPersonId: string | null;
    involvement: {
        ownedServices: string[];
        activeRepos: string[];
        incidentServices: string[];
        collaboratorPersonIds: string[];
    };
    sections: CatchupSection[];
};
```

### `CatchupItem` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type CatchupItem = {
    itemId: string;
    title: string;
    modifiedAt: number;
    relevanceScore: number;
    relevanceReasons: string[];
};
```

### `CatchupSection` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type CatchupSection = {
    serviceId: string;
    totalItemsInWindow: number;
    items: CatchupItem[];
};
```

### `ChangelogBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ChangelogBrief = AgentBriefBase & {
    kind: "changelog";
    query: {

        sinceMs: number;
        nowMs: number;
        service: string | null;
    };
    mergedPrs: ChangelogRow[];
    deployments: ChangelogRow[];
    incidentsOpened: ChangelogRow[];
    incidentsResolved: ChangelogRow[];

    counts: ChangelogCounts;

    indexTimedCount: number;

    nonGithubMergedPrs: number;

    truncatedCount: number;
};
```

### `ChangelogCounts` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ChangelogCounts = {
    mergedPrs: number;
    deployments: number;
    incidentsOpened: number;
    incidentsResolved: number;
};
```

### `ChangelogRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ChangelogRow = {
    id: string;
    service: string;
    title: string;
    url: string | null;
    atMs: number;

    timeSource: "event" | "index";
};
```

### `ConflictBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ConflictBrief = AgentBriefBase & {
    kind: "conflict";
    query: {
        file: string;
    };
    startEntityId: string | null;
    collisions: ConflictFinding[];
};
```

### `ConflictFinding` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ConflictFinding = {
    peerId: string;
    who: string | null;
    service: string;
    collisionType: ConflictType;
    title: string;
    snippet: string;
    modifiedAt: number;
};
```

### `ConflictType` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ConflictType = "open_pr" | "assigned_ticket" | "recent_commit" | "open_branch";
```

### `ContractNegotiationResult` *(type-only)*

**Stability:** frozen

From `./contract-version.js`.

```ts
export type ContractNegotiationResult = {
    readonly ok: true;
    readonly version: string;
} | {
    readonly ok: false;
    readonly reason: "invalid-version" | "no-common-version";
};
```

### `DataColumn` *(type-only)*

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export interface DataColumn {
    readonly name: string;

    readonly type: string | null;
}
```

### `DecisionEvidence` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type DecisionEvidence = {
    kind: EvidenceKind;
    entityId: string | null;
    itemId: string | null;
    label: string;

    url: string | null;
    occurredAt: number | null;
};
```

### `DecisionsBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type DecisionsBrief = AgentBriefBase & {
    kind: "decisions";
    query: {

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
```

### `DecisionsEntry` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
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

    explain: DecisionsExplainTerm[];
    matchedVia: ServiceMatchRoute | null;
};
```

### `DecisionsExplainTerm` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type DecisionsExplainTerm = {
    term: string;
    value: number;
    detail: string;
};
```

### `DistributionChannel` *(type-only)*

**Stability:** frozen

From `./distribution-channel.js`.

```ts
export type DistributionChannel = "homebrew" | "scoop" | "winget" | "apt" | "yum" | "msi" | "pkg" | "desktop";
```

### `EMAIL_PROPERTIES`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare const EMAIL_PROPERTIES: readonly string[];
```

### `Evidence` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type Evidence = {
    itemId: string;
    type: "pr_authored" | "pr_reviewed" | "issue_opened" | "issue_resolved" | "incident_resolved" | "commit_authored" | "chat_mention" | "chat_post";
    serviceId: string;
    title: string;
    modifiedAt: number;
    weight: number;
};
```

### `EvidenceKind` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type EvidenceKind = "source" | "pr" | "commit" | "migration" | "iac" | "adr";
```

### `ExcellenceBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ExcellenceBrief = AgentBriefBase & {
    kind: "excellence";
    query: {
        service: string | null;
        team: string | null;
        windowDays: number;
    };

    services: ExcellenceService[];
    change: ExcellenceLane<{
        rows: ExcellenceChangeRow[];
        top: string[];
    }>;
    dora: ExcellenceLane<ExcellenceDoraServiceRow[]>;
    flags: ExcellenceLane<ExcellenceFlagsSummary>;
    incidents: ExcellenceLane<ExcellenceIncidentRow[]>;

    security?: ExcellenceLane<ExcellenceSecurityRow[]>;
};
```

### `ExcellenceChangeRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceChangeRow = {
    id: string;
    kind: "active";
    prs: number | null;
    prGap: string | null;
    deploys: number | null;
    deployGap: string | null;
    total: number;
} | {
    id: string;
    kind: "quiet";
} | {
    id: string;
    kind: "not_measurable";
    gaps: string[];
};
```

### `ExcellenceDoraMetricRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceDoraMetricRow = {
    name: string;
    value: number | null;
    unit: string;
    gap: string | null;
};
```

### `ExcellenceDoraServiceRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceDoraServiceRow = {
    id: string;
    metrics: ExcellenceDoraMetricRow[];
};
```

### `ExcellenceFlagsSummary` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceFlagsSummary = {
    kind: "unbound";
} | {
    kind: "counts";
    stale: number;
    fresh: number;
    notJudged: number;
    archived: number;
    notApplicable: number;

    staleKeys: string[];

    unsynced: string[];

    zeroRows: string[];

    emptyBindings: string[];

    unboundServices: string[];
};
```

### `ExcellenceIncidentRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceIncidentRow = {
    id: string;
    kind: "count";
    open: number;
    capped: boolean;

    unknown: number;

    unsynced: string[];
} | {
    id: string;
    kind: "no_bindings";
} | {
    id: string;

    kind: "no_data";
    unsynced: string[];
} | {
    id: string;

    kind: "unsynced";
    sources: string[];
};
```

### `ExcellenceLane` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceLane<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    reason: string;
};
```

### `ExcellenceSecurityRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceSecurityRow = {
    id: string;
    kind: "counts";
    critical: number;
    high: number;

    oldestCritical: {
        firstSeenMs: number;
        label: string;
    } | null;

    shared: string[];

    uncoveredRepos: string[];
}

 | {
    id: string;
    kind: "no_repos";
} | {
    id: string;
    kind: "no_scanner_data";
};
```

### `ExcellenceService` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExcellenceService = {
    id: string;
    declared: boolean;
    owners: CatalogSourced<string>[];
};
```

### `ExpertBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ExpertBrief = AgentBriefBase & {
    kind: "expert";

    query: {
        topicOrFile: string;
        itemUrl?: string | null;
    };
    ranked: ExpertFinding[];
};
```

### `ExpertFinding` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExpertFinding = {
    personId: string;
    displayName: string;
    evidence: Evidence[];
    score: number;
    confidence: "high" | "medium" | "low";
};
```

### `ExpertiseRank` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ExpertiseRank = "high" | "medium" | "low" | "none";
```

### `ExtensionContractError`

**Stability:** frozen

From `./contract-tests.js`.

```ts
export declare class ExtensionContractError extends Error {
    constructor(message: string);
}
```

### `ExtensionManifest` *(type-only)*

**Stability:** frozen

From `./types.js`.

```ts
export interface ExtensionManifest {
    $schema?: string;
    id: string;
    displayName: string;
    version: string;
    description: string;
    author: string;
    homepage?: string;
    icon?: string;
    entrypoint: string;
    runtime: "bun" | "node" | "python";
    permissions: Array<"read" | "write" | "delete">;
    hitlRequired: Array<"write" | "delete">;
    oauth?: {
        provider: string;
        scopes: string[];
        authUrl: string;
        tokenUrl: string;
        pkce: boolean;
    };
    syncInterval?: number;
    tags?: string[];

    contractVersions?: string[];
    minNimbusVersion: string;
}
```

### `ExtractionSource` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ExtractionSource = "llm" | "snippet" | "agent";
```

### `FLUX_KINDS`

**Stability:** experimental

From `./flux-cd/index.js`.

```ts
export declare const FLUX_KINDS: readonly FluxKindEntry[];
```

### `FederatedItemLite` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type FederatedItemLite = {
    title: string;
    snippet: string;
    service: string;
    modifiedAt: number;
};
```

### `FetchLike` *(type-only)*

**Stability:** stable

From `./crypto/service-account-token.js`.

```ts
export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;
```

### `FluxKindEntry` *(type-only)*

**Stability:** experimental

From `./flux-cd/index.js`.

```ts
export interface FluxKindEntry {
    readonly kind: string;
    readonly group: string;
    readonly version: string;
    readonly plural: string;
}
```

### `GapCategory` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type GapCategory = "missing_entity_type" | "missing_relation_emit" | "missing_connector" | "missing_user_identity" | "empty_index";
```

### `GapNote` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type GapNote = {
    category: GapCategory;
    detail: string;
    remediation?: string;
};
```

### `GhostBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type GhostBrief = AgentBriefBase & {
    kind: "ghost";
    query: {
        file: string;
    };
    startEntityId: string | null;
    findings: GhostFinding[];
};
```

### `GhostFinding` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type GhostFinding = {
    peerId: string;
    expert: string | null;
    rank: ExpertiseRank;
    context: FederatedItemLite[];
    suggestedContact: string;
};
```

### `GlossaryBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type GlossaryBrief = AgentBriefBase & {
    kind: "glossary";
    query: {
        term: string | null;
        limit: number;
    };

    mode: "list" | "term" | "miss";
    entries: GlossaryEntry[];
    matchedVia: GlossaryMatchedVia;
    suggestions: string[];
    stats: {

        total: number;

        hidden?: number;
        pending: number;
        vetoed: number;

        manual: number;

        agent?: number;
        lastPassAt: number | null;

        truncatedSources: number;
    };
};
```

### `GlossaryDefinitionSource` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type GlossaryDefinitionSource = "llm" | "snippet" | "manual" | "agent";
```

### `GlossaryEntry` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type GlossaryEntry = {
    term: string;
    definition: string | null;
    definitionSource: GlossaryDefinitionSource | null;
    docFreq: number;

    score: number;
    serviceSpread: number;
    firstSeenAt: number;
    lastSeenAt: number;
    topSources: GlossarySourceRef[];
    synonyms: string[];
    nearMisses: string[];
};
```

### `GlossaryMatchedVia` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type GlossaryMatchedVia = "exact" | "synonym" | null;
```

### `GlossarySourceRef` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type GlossarySourceRef = {
    itemId: string;
    title: string;

    url: string | null;
    service: string;
    modifiedAt: number;
};
```

### `GoogleServiceAccount` *(type-only)*

**Stability:** stable

From `./crypto/service-account-token.js`.

```ts
export interface GoogleServiceAccount {
    readonly clientEmail: string;
    readonly privateKey: string;
    readonly tokenUri: string;
}
```

### `HitlRequest` *(type-only)*

**Stability:** frozen

From `./hitl-request.js`.

```ts
export interface HitlRequest {
    actionId: string;
    summary: string;
    diff?: string;
}
```

### `HuddleBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type HuddleBrief = AgentBriefBase & {
    kind: "huddle";
    query: {
        sinceMs: number;
    };
    contributions: HuddleContribution[];
};
```

### `HuddleContribution` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type HuddleContribution = {
    peerId: string;
    who: string | null;
    prs: FederatedItemLite[];
    tickets: FederatedItemLite[];
    incidents: FederatedItemLite[];
};
```

### `ImpactBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ImpactBrief = AgentBriefBase & {
    kind: "impact";
    query: {
        fileOrPrUrl: string;
    };
    startEntityId: string | null;
    affected: ImpactFinding[];
};
```

### `ImpactCategory` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type ImpactCategory = "service" | "pipeline" | "dashboard" | "oncall_rotation" | "downstream_repo";
```

### `ImpactFinding` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ImpactFinding = {
    category: "service" | "pipeline" | "dashboard" | "oncall_rotation" | "downstream_repo";
    affectedItemId: string;
    affectedTitle: string;
    serviceId: string;
    hops: number;
    pathSummary: string;
};
```

### `ItemType` *(type-only)*

**Stability:** frozen

From `./types.js`.

```ts
export type ItemType = KnownItemType | (string & {});
```

### `JanitorBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type JanitorBrief = AgentBriefBase & {
    kind: "janitor";
    query: {
        resourceRef: string;
        idleDays: number;
    };
    idle: boolean;
    proposalSuppressed: boolean;
    cleanupAction: string | null;
    peersClear: number;
    peersTouched: JanitorPeerTouch[];
};
```

### `JanitorPeerTouch` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type JanitorPeerTouch = {
    peerId: string;
    who: string | null;
    lastSeenDaysAgo: number | null;
};
```

### `JmapAttachmentMeta` *(type-only)*

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export interface JmapAttachmentMeta {
    readonly name: string | null;
    readonly sizeBytes: number | null;
    readonly mimeType: string | null;
}
```

### `JmapEmailView` *(type-only)*

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export interface JmapEmailView {
    readonly id: string;
    readonly messageId: string | null;
    readonly subject: string | null;
    readonly from: readonly string[];
    readonly to: readonly string[];
    readonly cc: readonly string[];
    readonly receivedAt: string | null;
    readonly attachments: readonly JmapAttachmentMeta[];
    readonly preview: string;
}
```

### `JmapSession` *(type-only)*

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export interface JmapSession {
    readonly apiUrl: string;
    readonly accountId: string;
}
```

### `KNOWN_ITEM_TYPES`

**Stability:** frozen

From `./item-types.js`.

```ts
export declare const KNOWN_ITEM_TYPES: readonly ["account", "api_endpoint", "app", "application", "board", "bookmark", "build", "ci_run", "code_issue", "code_symbol", "conversation", "dag", "dashboard", "data_model", "data_pipeline", "data_quality_test", "deal", "dependency", "deployment", "design", "email", "event", "feature_flag", "file", "finding", "folder", "git_commit", "highlight", "incident", "index", "invoice", "issue", "job", "job_posting", "k8s_workload", "lambda_function", "log_group", "meeting", "message", "ml_model", "model", "monitor", "obsidian_note", "opportunity", "page", "photo", "posting", "pr", "project", "question", "reference", "release", "report", "resource", "saved_query", "sink", "site", "story", "subscription", "sync_heartbeat", "table", "ticket", "time_off", "transaction", "transcript", "vulnerability", "web_clip", "worker"];
```

### `KnownItemType` *(type-only)*

**Stability:** frozen

From `./item-types.js`.

```ts
export type KnownItemType = (typeof KNOWN_ITEM_TYPES)[number];
```

### `MAIL_CAPABILITY`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare const MAIL_CAPABILITY = "urn:ietf:params:jmap:mail";
```

### `MAX_BODY_VALUE_BYTES`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare const MAX_BODY_VALUE_BYTES = 2048;
```

### `ManifestNestedTooDeep`

**Deprecated:** since 1.32.0 — use `CanonicalizationError` (reason `"nesting-too-deep"`) from `@nimbus-dev/sdk/signing` instead, which implements `docs/spec/signing/v1/canonical-json.md` with a single closed error type in place of one class per failure mode. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/canonical-json.js`.

```ts
export declare class ManifestNestedTooDeep extends Error {
    readonly name = "ManifestNestedTooDeep";
}
```

### `ManifestViolation` *(type-only)*

**Stability:** frozen

From `./contract-tests.js`.

```ts
export interface ManifestViolation {

    readonly rule: string;

    readonly path: string;

    readonly message: string;
}
```

### `MockGateway`

**Stability:** stable

From `./testing/index.js`.

```ts
export declare class MockGateway {
    callTool(_toolName: string, _input: Record<string, unknown>): Promise<unknown>;
}
```

### `NegotiateAgentActions` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateAgentActions = {
    excluded: number;
    unmatched: number;
};
```

### `NegotiateAuthoredPrs` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateAuthoredPrs = {
    count: number;
    merged: number;
    mergedCoverage: NegotiateCoverage;
    evidence: NegotiateEvidence;
    stats: {
        additions: number;
        deletions: number;
        changedFiles: number;
    } | null;
    statsCoverage: NegotiateCoverage;
};
```

### `NegotiateBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type NegotiateBrief = AgentBriefBase & {
    kind: "negotiate";
    query: {
        sinceMs: number;
    };
    subject: NegotiateSubject;

    sources: {

        personalDocsConfigured: boolean;

        personalDocsRecognised: string[];

        personalDocsUnrecognised: string[];
        personalDocsConfigKey: string;
    };

    unavailableEvidence: string[];

    authoredPrs: NegotiateAuthoredPrs | null;
    reviewedPrs: NegotiateReviewedPrs | null;
    incidents: NegotiateIncidents | null;
    tickets: NegotiateTickets | null;
    ownership: NegotiateOwnership | null;
    decisions: NegotiateDecisions | null;
    writing: NegotiateWriting | null;
};
```

### `NegotiateCoverage` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateCoverage = {
    covered: number;
    total: number;
};
```

### `NegotiateDecisions` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateDecisions = {
    authored: number;

    unattributable: number;

    evidence: NegotiateEvidence;
};
```

### `NegotiateEvidence` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateEvidence = {
    refs: NegotiateEvidenceRef[];
    total: number;
};
```

### `NegotiateEvidenceRef` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateEvidenceRef = {
    title: string;
    url: string | null;
};
```

### `NegotiateIncidents` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateIncidents = {
    resolved: number;
    assigned: number;
    unattributable: number;

    errorIssuesAssigned: number;
    evidence: NegotiateEvidence;
};
```

### `NegotiateOwnership` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateOwnership = {
    services: string[];
    directories: string[];

    lastPassAt: number | null;

    truncated: boolean;

    unmappedIdentitiesInIndex: number;
};
```

### `NegotiateReviewedPrs` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateReviewedPrs = {
    count: number;
    approved: number;
    changesRequested: number;

    otherOrUnknown: number;
    evidence: NegotiateEvidence;
};
```

### `NegotiateSubject` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateSubject = {
    personId: string | null;

    source: "override" | "git" | "os" | "unresolved" | "explicit";
    displayName: string | null;

    isOther: boolean;
};
```

### `NegotiateTickets` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateTickets = {
    opened: number;
    closedByAuthoredPr: number;
    agentActions: NegotiateAgentActions;

    evidence: NegotiateEvidence;
};
```

### `NegotiateWriting` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NegotiateWriting = {
    docs: number;
    notes: number;
    messages: number;
    evidence: NegotiateEvidence;
    agentActions: NegotiateAgentActions;
};
```

### `NimbusExtensionServer`

**Stability:** stable

From `./server.js`.

```ts
export declare class NimbusExtensionServer<TClient = unknown> {
    private readonly _options;
    constructor(options: ExtensionServerOptions<TClient>);
    registerTool<TInput>(_name: string, _definition: ToolDefinition<TInput, TClient>): void;
    start(): void;

    handshake(io: HandshakeIo, options?: Pick<HandshakeOptions, "reader">): Promise<HandshakeResult>;
}
```

### `NimbusItem` *(type-only)*

**Stability:** frozen

From `./types.js`.

```ts
export interface NimbusItem {
    id: string;
    service: string;
    itemType: ItemType;
    name: string;
    mimeType?: string;
    sizeBytes?: number;
    createdAt?: number;
    modifiedAt?: number;
    url?: string;
    parentId?: string;
    rawMeta?: Record<string, unknown>;
}
```

### `NimbusPersonaToml` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type NimbusPersonaToml = {
    tone: PersonaTone;
    voice: PersonaVoice;
};
```

### `NonIntegerNumberInManifest`

**Deprecated:** since 1.32.0 — use `CanonicalizationError` from `@nimbus-dev/sdk/signing` instead, which implements `docs/spec/signing/v1/canonical-json.md` with a single closed error type in place of one class per failure mode. This class is thrown for a *finite* non-integer (e.g. `1.5`), which the new surface classifies as reason `"non-integer-number"` — the same mapping. It is also thrown for `NaN` and `±Infinity`, because `Number.isInteger` is false for those too; the new surface classifies a non-finite value as `"number-out-of-range"` instead, not `"non-integer-number"`, so a migrating caller must branch on finiteness, not on this class alone. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/canonical-json.js`.

```ts
export declare class NonIntegerNumberInManifest extends Error {
    readonly name = "NonIntegerNumberInManifest";
}
```

### `OncallBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type OncallBrief = AgentBriefBase & {
    kind: "oncall";
    query: {

        sinceMs: number;
        nowMs: number;
    };
    selection: OncallSelection;

    incident: OncallIncident;
    otherActiveIncidents: OncallOtherIncident[];
    syncFreshness: OncallSyncFreshness;

    onCallNow: OncallOnCallNow | null;
    binding: OncallServiceBinding;
    deployment: OncallDeployment | null;
    change: OncallChange | null;
    ciRun: OncallCiRun | null;
    messages: OncallMessage[];
    priorIncidents: OncallPriorIncident[];

    counts: OncallCounts;

    truncatedCount: number;
};
```

### `OncallChange` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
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
```

### `OncallCiRun` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallCiRun = {
    id: string;
    title: string;
    url: string | null;
    service: string;
    conclusion: string | null;
    atMs: number;
};
```

### `OncallCounts` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallCounts = {
    messages: number;
    priorIncidents: number;
};
```

### `OncallDeployment` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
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
```

### `OncallIncident` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallIncident = {
    id: string;
    title: string;
    url: string | null;

    status: string | null;

    severity: string | null;
    urgency: string | null;
    openedAtMs: number | null;
    pagerdutyServiceId: string | null;
    assigneeEmails: string[];
};
```

### `OncallMessage` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallMessage = {
    id: string;
    service: string;
    title: string;
    url: string | null;
    atMs: number;
};
```

### `OncallNowShift` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallNowShift = {
    userName: string;
    scheduleName: string | null;
    policyName: string | null;
    level: number | null;

    endMs: number | null;
    isMe: boolean;
    source: "pagerduty" | "jsm";
};
```

### `OncallOnCallNow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallOnCallNow = {
    status: "ok" | "none_on_call" | "no_match" | "no_data";
    asOfMs: number;
    shifts: OncallNowShift[];

    next: OncallNowShift[];
    sources: {
        source: "pagerduty" | "jsm";
        oldestFetchedMs: number | null;
        stale: boolean;
    }[];

    gaps: string[];
};
```

### `OncallOtherIncident` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallOtherIncident = {
    id: string;
    title: string;
    openedAtMs: number | null;
};
```

### `OncallPriorIncident` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallPriorIncident = {
    id: string;
    title: string;
    url: string | null;
    openedAtMs: number | null;

    resolvedAtMs: number | null;

    closed: boolean;
    resolvedByEmail: string | null;
};
```

### `OncallSelection` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallSelection = "explicit" | "auto_assigned" | "auto_service";
```

### `OncallServiceBinding` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallServiceBinding = {
    nimbusServiceId: string | null;
    pagerdutyServiceId: string | null;
};
```

### `OncallSyncFreshness` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OncallSyncFreshness = {
    lastSyncMs: number | null;

    ageMs: number | null;

    reason: "no_sync_record" | "never_synced" | null;
};
```

### `OwnershipBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type OwnershipBrief = AgentBriefBase & {
    kind: "ownership";
    query: {
        path: string | null;
        service: string | null;

        itemUrl: string | null;
    };

    target: OwnershipTargetView | null;
    parentDirectory: OwnershipTargetView | null;

    service: OwnershipServiceAnswer | null;

    codeowners?: OwnershipCodeownersAnswer | null;
    coverage: OwnershipCoverage;
};
```

### `OwnershipCodeownersAnswer` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OwnershipCodeownersAnswer = {
    status: "found";
    owners: string[];
    file: string;

    line: number;

    lines: number[];
} | {
    status: "no_match";
    file: string;
} | {
    status: "fetch_failed";
    detail: string;
} | {
    status: "no_file" | "not_fetched" | "not_bound" | "unsupported_provider" | "no_repo";
};
```

### `OwnershipCoverage` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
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
```

### `OwnershipOwner` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OwnershipOwner = {
    externalId: string;
    label: string;

    share: number;

    resolved: boolean;
};
```

### `OwnershipServiceAnswer` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OwnershipServiceAnswer = {
    id: string;
    owners?: CatalogSourced<string>[];
} | {
    ambiguous: string[];
};
```

### `OwnershipTargetView` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type OwnershipTargetView = {
    kind: "source_file" | "directory" | "service";

    displayPath: string;
    owners: OwnershipOwner[];

    ownerCount: number | null;
    ownersAboveFloor: number | null;
    truncated: boolean | null;
};
```

### `PREVIEW_MAX_CHARS`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare const PREVIEW_MAX_CHARS = 2000;
```

### `ParquetMetadataLike` *(type-only)*

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export interface ParquetMetadataLike {
    readonly schema?: ReadonlyArray<{
        name?: unknown;
        type?: unknown;
    }>;
    readonly num_rows?: number | bigint;
}
```

### `ParsedEvent` *(type-only)*

**Stability:** frozen

From `./icalendar.js`.

```ts
export interface ParsedEvent {
    readonly uid: string;
    readonly recurrenceId: string | null;
    readonly summary: string | null;
    readonly description: string | null;
    readonly location: string | null;
    readonly start: string | null;
    readonly end: string | null;
    readonly allDay: boolean;
    readonly status: string | null;
    readonly organizer: string | null;
    readonly attendees: readonly string[];
    readonly rrule: string | null;
    readonly dtstamp: string | null;
}
```

### `PersonaTone` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PersonaTone = "neutral" | "terse" | "formal" | "casual" | "verbose";
```

### `PersonaVoice` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PersonaVoice = "neutral" | "opinionated" | "collective";
```

### `PreflightBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type PreflightBrief = AgentBriefBase & {
    kind: "preflight";
    query: {
        ref: string;
        namespace: string;
    };
    downstreams: PreflightDownstream[];
    anyFailed: boolean;
    anyIncomplete: boolean;
};
```

### `PreflightDownstream` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PreflightDownstream = {
    peerId: string;
    who: string | null;
    status: "pass" | "fail" | "declined" | "not_configured";
    summary: string;
};
```

### `PremortemBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type PremortemBrief = AgentBriefBase & {
    kind: "premortem";
    query: {
        epicRef: string;
        serviceOverrides: string[] | null;
    };

    epic: PremortemEpicView | null;

    services: string[];
    cohort: PremortemCohortResult;

    risks: PremortemRisk[];
    themes: PremortemTheme[];
    watchers: PremortemWatcherProposal[];
};
```

### `PremortemCohortCandidate` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemCohortCandidate = {
    itemId: string;
    key: string;
    title: string;
    services: string[];

    createdAtMs: number | null;
    resolvedAtMs: number;
    statusCategory: "done" | "canceled";
    childCount: number;
    score: number;
};
```

### `PremortemCohortResult` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemCohortResult = {
    members: PremortemCohortCandidate[];
    scannedCount: number;
    oldestResolvedAtMs: number | null;
};
```

### `PremortemEpicView` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemEpicView = {
    itemId: string;

    key: string;
    title: string;

    tracker?: "linear";
};
```

### `PremortemProposalRiskKind` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemProposalRiskKind = "incident_coupling" | "deploy_failure";
```

### `PremortemRisk` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemRisk = {
    kind: PremortemRiskKind;

    summary: string;

    value: number | null;

    expectationOnly: boolean;
};
```

### `PremortemRiskKind` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemRiskKind = "cycle_time" | "size_overrun" | "review_drag" | "incident_coupling" | "abandonment";
```

### `PremortemTheme` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemTheme = {
    id: string;
    service: string;
    label: string;
    status: "extracted" | "demoted";
    confidence: number;
    evidenceCount: number;
    lastSeenAt: number;
};
```

### `PremortemWatcherProposal` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type PremortemWatcherProposal = {
    watcherId: string;
    service: string;
    riskKind: PremortemProposalRiskKind;
    state: "created" | "already_present" | "suppressed";
};
```

### `PublisherKeyMismatch`

**Deprecated:** since 1.32.0 — use `SignatureError` from `@nimbus-dev/sdk/signing` instead. The detached JWS envelope that replaces the flat `publisher.key` + `signature` shape this error class belongs to has now shipped, specified at `docs/spec/signing/v1/manifest-signature.md`. That surface reports **one** error class carrying a `reason` from §10's closed ten (`SIGNATURE_REASONS`) in place of one class per failure mode, so there is no subclass to catch. This one has no direct counterpart at all: the envelope resolves a key by RFC 7638 thumbprint against a caller-supplied trusted set rather than comparing a key the manifest declares, so the nearest reason is `kid-unknown`. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare class PublisherKeyMismatch extends Error {
    readonly name = "PublisherKeyMismatch";
}
```

### `ROW_DATA_TOOL_SEGMENTS`

**Stability:** frozen

From `./contract-tests.js`.

```ts
export declare const ROW_DATA_TOOL_SEGMENTS: ReadonlySet<string>;
```

### `ResolveChannelOptions` *(type-only)*

**Stability:** frozen

From `./distribution-channel.js`.

```ts
export interface ResolveChannelOptions {

    env?: Record<string, string | undefined>;

    execPath?: string;

    realpath?: (p: string) => string;

    readFile?: (path: string) => string | null;

    platform?: NodeJS.Platform;
}
```

### `RowDataToolCandidate` *(type-only)*

**Stability:** frozen

From `./contract-tests.js`.

```ts
export interface RowDataToolCandidate {
    readonly name: string;
    readonly description?: string;
}
```

### `RowDataViolation` *(type-only)*

**Stability:** frozen

From `./contract-tests.js`.

```ts
export interface RowDataViolation {

    readonly tool: string;

    readonly segment: string;
}
```

### `SUBMISSION_CAPABILITY`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare const SUBMISSION_CAPABILITY = "urn:ietf:params:jmap:submission";
```

### `SelfPersonSource` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type SelfPersonSource = "override" | "git" | "os" | "unresolved";
```

### `ServiceMatchRoute` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type ServiceMatchRoute = "repo" | "ticket-key";
```

### `SignJwtOptions` *(type-only)*

**Stability:** stable

From `./crypto/jwt.js`.

```ts
export interface SignJwtOptions {
    readonly header: Record<string, unknown>;
    readonly payload: Record<string, unknown>;

    readonly privateKeyPem: string;

    readonly dsaEncoding?: "ieee-p1363" | "der";
}
```

### `SignatureDisableReason` *(type-only)*

**Deprecated:** since 1.32.0 — use `SignatureReason` from `@nimbus-dev/sdk/signing` instead. The detached JWS envelope that replaces the flat `publisher.key` + `signature` shape this type describes has now shipped (`docs/spec/signing/v1/manifest-signature.md`), and §10's ten tokens are the closed set that supersedes these four. The two sets are not a renaming of one another: `publisher_key_missing` has no counterpart, because an envelope carries no key of its own, and the ten distinguish failures these four collapse. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export type SignatureDisableReason = "publisher_key_missing" | "publisher_key_mismatch" | "signature_failed" | "signature_malformed";
```

### `SignatureInvalid`

**Deprecated:** since 1.32.0 — use `SignatureError` from `@nimbus-dev/sdk/signing` instead. The detached JWS envelope that replaces the flat `publisher.key` + `signature` shape this error class belongs to has now shipped, specified at `docs/spec/signing/v1/manifest-signature.md`. That surface reports **one** error class carrying a `reason` from §10's closed ten (`SIGNATURE_REASONS`) in place of one class per failure mode, so there is no subclass to catch. This one maps cleanly: reason `signature-invalid`. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare class SignatureInvalid extends Error {
    readonly name = "SignatureInvalid";
}
```

### `SignatureInvalidFormat`

**Deprecated:** since 1.32.0 — use `SignatureError` from `@nimbus-dev/sdk/signing` instead. The detached JWS envelope that replaces the flat `publisher.key` + `signature` shape this error class belongs to has now shipped, specified at `docs/spec/signing/v1/manifest-signature.md`. That surface reports **one** error class carrying a `reason` from §10's closed ten (`SIGNATURE_REASONS`) in place of one class per failure mode, so there is no subclass to catch. This one splits three ways there, by what was malformed: `envelope-malformed`, `base64url-invalid`, or `key-unsupported` for a key whose `x` does not decode to 32 octets. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare class SignatureInvalidFormat extends Error {
    readonly name = "SignatureInvalidFormat";
}
```

### `StandupBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type StandupBrief = AgentBriefBase & {
    kind: "standup";
    query: {

        sinceMs: number;
        nowMs: number;
    };
    identity: StandupIdentity;

    prsActive: StandupRow[];
    prsMerged: StandupRow[];
    reviews: StandupRow[];

    reviewedPrs?: StandupReviewedPr[];
    ticketsOpened: StandupRow[];
    incidents: StandupRow[];
    messages: StandupRow[];

    counts: StandupCounts;

    threadCount: number;

    approximateCount: number;

    nonGithubMergedPrs: number;

    perSection?: number;

    truncatedCount: number;
};
```

### `StandupCounts` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type StandupCounts = {
    prsActive: number;
    prsMerged: number;
    reviews: number;

    reviewedPrs?: number;
    ticketsOpened: number;
    incidents: number;
    messages: number;
};
```

### `StandupGithubAccount` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type StandupGithubAccount = {
    personId: string;
    displayName: string | null;

    counted: boolean;
};
```

### `StandupIdentity` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type StandupIdentity = {
    personId: string;
    source: SelfPersonSource;

    displayName: string | null;

    personRowExists: boolean;

    githubAccount?: StandupGithubAccount;
};
```

### `StandupReviewedPr` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type StandupReviewedPr = {

    key: string;
    title: string;
    url: string | null;

    atMs: number;
    reviews: number;
};
```

### `StandupRow` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type StandupRow = {
    id: string;
    service: string;
    title: string;
    url: string | null;
    atMs: number;
    timeBasis: StandupTimeBasis;
};
```

### `StandupTimeBasis` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type StandupTimeBasis = "event_field" | "event_column" | "last_touch";
```

### `StorybookStory` *(type-only)*

**Stability:** experimental

From `./storybook/index.js`.

```ts
export interface StorybookStory {
    readonly id: string;
    readonly title: string | null;
    readonly name: string | null;
    readonly importPath: string | null;
    readonly tags: readonly string[];
    readonly entryType: string | null;
}
```

### `SynthesisDiscardReason` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type SynthesisDiscardReason = "timeout" | "contract_violation" | "egress_append_failed" | "provider_error" | "empty_result" | "unchanged" | "no_lead";
```

### `SynthesisProvenance` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type SynthesisProvenance = {
    attempted: false;
    reason: "disabled" | "no_eligible_provider" | "reserved_extraction_failed" | "nothing_to_rewrite";
} | {
    attempted: true;
    used: true;
    model: string;
    remote: boolean;
    persona?: NimbusPersonaToml;
} | {
    attempted: true;
    used: false;
    reason: SynthesisDiscardReason;
    violations?: string[];
    detail?: string;
    persona?: NimbusPersonaToml;
};
```

### `UnsupportedManifestValueType`

**Deprecated:** since 1.32.0 — use `CanonicalizationError` (reason `"unsupported-type"`) from `@nimbus-dev/sdk/signing` instead, which implements `docs/spec/signing/v1/canonical-json.md` with a single closed error type in place of one class per failure mode. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/canonical-json.js`.

```ts
export declare class UnsupportedManifestValueType extends Error {
    readonly name = "UnsupportedManifestValueType";
}
```

### `WhyBrief` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type WhyBrief = AgentBriefBase & {
    kind: "why";
    query: {
        ref: string;
        line: number | null;
    };
    subject: WhySubject | null;

    changeSubject?: WhyChangeSubject | null;

    itemSubject?: WhyItemSubject | null;
    findings: WhyFinding[];
};
```

### `WhyChangeSubject` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type WhyChangeSubject = {

    itemId: string;

    entityId: string;

    repo: string;

    number: number | null;
    url: string;
    title: string;

    modifiedAt: number | null;
};
```

### `WhyFinding` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type WhyFinding = {
    lane: WhyLane;
    title: string;
    detail: string;
    url: string | null;
    occurredAt: number | null;
    entityId: string | null;
};
```

### `WhyItemSubject` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type WhyItemSubject = {

    itemId: string;

    entityId: string;

    number: number | null;

    url: string | null;
    title: string;

    modifiedAt: number | null;

    service: string;

    type: string;
};
```

### `WhyLane` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type WhyLane = "authorship" | "pull_request" | "ticket" | "discussion" | "driver" | "downstream";
```

### `WhyPeek` *(type-only)*

**Stability:** stable

From `./agents/brief-composites.js`.

```ts
export type WhyPeek = {
    subject: {
        repoRoot: string;
        filePath: string;
        lineNo: number;
    } | null;
    author: string | null;
    authorEmail: string | null;
    commitSha: string | null;
    committedAt: number | null;
    commitSubject: string | null;
    pr: {
        number: number | null;
        title: string;
        url: string | null;
    } | null;
    ticket: {
        key: string;
        title: string;
        url: string | null;
    } | null;
    hasMore: boolean;
};
```

### `WhySubject` *(type-only)*

**Stability:** stable

From `./agents/brief-types.js`.

```ts
export type WhySubject = {
    repoRoot: string;
    filePath: string;
    lineNo: number | null;
    symbol: string | null;
};
```

### `asRecord`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function asRecord(v: unknown): Record<string, unknown> | null;
```

### `asString`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function asString(v: unknown): string | null;
```

### `assertNoRowDataTools`

**Stability:** frozen

From `./contract-tests.js`.

```ts
export declare function assertNoRowDataTools(tools: ReadonlyArray<RowDataToolCandidate>, context?: string): void;
```

### `base64UrlJson`

**Stability:** stable

From `./crypto/jwt.js`.

```ts
export declare function base64UrlJson(value: unknown): string;
```

### `buildGetRequest`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function buildGetRequest(accountId: string, id: string): unknown;
```

### `buildListRequest`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function buildListRequest(accountId: string, limit: number): unknown;
```

### `buildSearchRequest`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function buildSearchRequest(accountId: string, query: string, limit: number): unknown;
```

### `buildVEvent`

**Stability:** frozen

From `./icalendar.js`.

```ts
export declare function buildVEvent(input: BuildEventInput, now: string): string;
```

### `canonicalize`

**Deprecated:** since 1.32.0 — use `canonicalize` from `@nimbus-dev/sdk/signing`, which implements `docs/spec/signing/v1/canonical-json.md`. This function sorts keys in UTF-16 code-unit order, which disagrees with the Python and Go bindings for any key containing an astral character (RFC-0020 §2.1), and normalizes string values to NFC, which the new surface drops entirely (RFC-0020 §3). **The NFC call is the most important migration hazard**: this function applies `value.normalize("NFC")` to every string value, so a non-NFC input (e.g. `"é"`, "e" + combining acute) canonicalizes to different bytes than `@nimbus-dev/sdk/signing`'s byte-preserving `canonicalize` produces for the same input — a signature made against one surface's output will not verify against the other's for any manifest containing a non-NFC string. There is no reason token for this: it is a difference in output bytes, not a rejection. This function also throws `NonIntegerNumberInManifest` for `NaN` and `±Infinity`, which the new surface classifies as `"number-out-of-range"`, not `"non-integer-number"` — see that class's own doc. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/canonical-json.js`.

```ts
export declare function canonicalize(value: unknown, depth?: number): string;
```

### `canonicalizeManifest`

**Deprecated:** since 1.32.0 — use `canonicalizeManifest` from `@nimbus-dev/sdk/signing`, which implements `docs/spec/signing/v1/canonical-json.md`. This function sorts keys in UTF-16 code-unit order, which disagrees with the Python and Go bindings for any key containing an astral character (RFC-0020 §2). It also normalizes every string value to NFC via the `canonicalize` it calls, where the new surface is byte-preserving and does not normalize — a non-NFC field produces different canonical bytes on the two surfaces, so a signature made on one will not verify on the other. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/canonical-json.js`.

```ts
export declare function canonicalizeManifest(manifest: object): Uint8Array;
```

### `capPreview`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function capPreview(text: string): string;
```

### `channelUpgradeHint`

**Stability:** frozen

From `./distribution-channel.js`.

```ts
export declare function channelUpgradeHint(channel: DistributionChannel): string;
```

### `createBriefGuard`

**Stability:** stable

From `./agents/guard-factory.js`.

```ts
export declare function createBriefGuard<T>(kind: string, extra: (b: Record<string, unknown>) => boolean, opts?: {
    requireQuery?: boolean;
}): (x: unknown) => x is T;
```

### `createScopedAuditLogger`

**Deprecated:** since 1.16.0 — use `createEmitter` from `@nimbus-dev/sdk/diagnostics` instead. May be removed in 2.0.0.

**Stability:** stable

From `./audit-logger.js`.

```ts
export declare function createScopedAuditLogger(extensionId: string, emit: AuditEmit): AuditLogger;
```

### `declaredVersionsMatch`

**Stability:** frozen

From `./contract-version.js`.

```ts
export declare function declaredVersionsMatch(manifestVersions: readonly unknown[], helloVersions: readonly string[]): boolean;
```

### `decodeBase64`

**Deprecated:** since 1.32.0 — use `base64urlDecode` from `@nimbus-dev/sdk/signing` instead, which has now shipped. **It is not a drop-in.** That pair is strict base64**url** per `docs/spec/signing/v1/manifest-signature.md` §4 — the `-_` alphabet, no `=` padding, and a decoder that rejects a non-canonical final quantum — where this function is standard base64 over `+/` with padding. Bytes encoded here do not round-trip through `base64urlDecode`. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare function decodeBase64(s: string): Uint8Array;
```

### `encodeBase64`

**Deprecated:** since 1.32.0 — use `base64urlEncode` from `@nimbus-dev/sdk/signing` instead, which has now shipped. **It is not a drop-in.** That pair is strict base64**url** per `docs/spec/signing/v1/manifest-signature.md` §4 — the `-_` alphabet, no `=` padding, and a decoder that rejects a non-canonical final quantum — where this function is standard base64 over `+/` with padding. Bytes encoded here do not round-trip through `base64urlDecode`. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare function encodeBase64(bytes: Uint8Array): string;
```

### `errorToHardDisableReason`

**Deprecated:** since 1.32.0 — use `SignatureError#reason` from `@nimbus-dev/sdk/signing` directly instead, with no mapper at all. The detached JWS envelope that replaces the flat `publisher.key` + `signature` shape whose errors this function maps has now shipped (`docs/spec/signing/v1/manifest-signature.md`), and its single error class already carries one of §10's closed ten (`SIGNATURE_REASONS`), so there is nothing left to map from. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare function errorToHardDisableReason(err: unknown): SignatureDisableReason;
```

### `extractAttachments`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function extractAttachments(v: unknown): JmapAttachmentMeta[];
```

### `extractEmailList`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function extractEmailList(parsed: unknown): unknown[];
```

### `findRowDataTools`

**Stability:** frozen

From `./contract-tests.js`.

```ts
export declare function findRowDataTools(tools: ReadonlyArray<RowDataToolCandidate>): RowDataViolation[];
```

### `firstLineAndRows`

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export declare function firstLineAndRows(text: string, truncated: boolean): {
    firstLine: string;
    rowCountEstimate: number | null;
};
```

### `formatAddress`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function formatAddress(a: unknown): string;
```

### `formatAddresses`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function formatAddresses(v: unknown): string[];
```

### `generateEd25519Keypair`

**Deprecated:** since 1.32.0 — use `generateSigningKey` from `@nimbus-dev/sdk/signing` instead, which has now shipped. It returns a `{ privateKey, publicKey }` pair of JWKs (`kty: "OKP"`, `crv: "Ed25519"`, base64url `x` / `d`) rather than raw 32-byte arrays, and it is **async**, because it uses `crypto.subtle.generateKey` where this function uses `node:crypto` synchronously. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare function generateEd25519Keypair(): {
    privkey: Uint8Array;
    pubkey: Uint8Array;
};
```

### `isCatchupBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isCatchupBrief: (x: unknown) => x is CatchupBrief;
```

### `isChangelogBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isChangelogBrief: (x: unknown) => x is ChangelogBrief;
```

### `isConflictBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isConflictBrief: (x: unknown) => x is ConflictBrief;
```

### `isDecisionsBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isDecisionsBrief: (x: unknown) => x is DecisionsBrief;
```

### `isExcellenceBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isExcellenceBrief: (x: unknown) => x is ExcellenceBrief;
```

### `isExpertBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isExpertBrief: (x: unknown) => x is ExpertBrief;
```

### `isGhostBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isGhostBrief: (x: unknown) => x is GhostBrief;
```

### `isGlossaryBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isGlossaryBrief: (x: unknown) => x is GlossaryBrief;
```

### `isHitlRequest`

**Stability:** frozen

From `./hitl-request.js`.

```ts
export declare function isHitlRequest(value: unknown): value is HitlRequest;
```

### `isHuddleBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isHuddleBrief: (x: unknown) => x is HuddleBrief;
```

### `isImpactBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isImpactBrief: (x: unknown) => x is ImpactBrief;
```

### `isJanitorBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isJanitorBrief: (x: unknown) => x is JanitorBrief;
```

### `isKnownItemType`

**Stability:** frozen

From `./item-types.js`.

```ts
export declare function isKnownItemType(v: unknown): v is KnownItemType;
```

### `isNegotiateBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isNegotiateBrief: (x: unknown) => x is NegotiateBrief;
```

### `isOncallBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isOncallBrief: (x: unknown) => x is OncallBrief;
```

### `isOwnershipBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isOwnershipBrief: (x: unknown) => x is OwnershipBrief;
```

### `isPreflightBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isPreflightBrief: (x: unknown) => x is PreflightBrief;
```

### `isPremortemBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isPremortemBrief: (x: unknown) => x is PremortemBrief;
```

### `isStandupBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isStandupBrief: (x: unknown) => x is StandupBrief;
```

### `isWhyBrief`

**Stability:** stable

From `./agents/brief-guards.js`.

```ts
export declare const isWhyBrief: (x: unknown) => x is WhyBrief;
```

### `jsKind`

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export declare function jsKind(v: unknown): string;
```

### `manifestContractVersions`

**Stability:** frozen

From `./contract-version.js`.

```ts
export declare function manifestContractVersions(manifest: unknown): readonly unknown[];
```

### `methodResponseArgs`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function methodResponseArgs(parsed: unknown, methodName: string): Record<string, unknown> | null;
```

### `mintGoogleAccessToken`

**Stability:** stable

From `./crypto/service-account-token.js`.

```ts
export declare function mintGoogleAccessToken(sa: GoogleServiceAccount, fetchFn?: FetchLike, nowMs?: number, scope?: string): Promise<string | null>;
```

### `negotiateContractVersion`

**Stability:** frozen

From `./contract-version.js`.

```ts
export declare function negotiateContractVersion(local: readonly unknown[], remote: readonly unknown[]): ContractNegotiationResult;
```

### `parquetColumnsFromMetadata`

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export declare function parquetColumnsFromMetadata(meta: ParquetMetadataLike): {
    columns: DataColumn[];
    rowCountEstimate: number | null;
};
```

### `parseCsvHeader`

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export declare function parseCsvHeader(firstLine: string): DataColumn[];
```

### `parseICalendar`

**Stability:** frozen

From `./icalendar.js`.

```ts
export declare function parseICalendar(ics: string): ParsedEvent[];
```

### `parseJsonColumns`

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export declare function parseJsonColumns(parsed: unknown): {
    columns: DataColumn[];
    rowCountEstimate: number | null;
};
```

### `parseJsonlColumns`

**Stability:** frozen

From `./data-profile/index.js`.

```ts
export declare function parseJsonlColumns(firstLine: string): DataColumn[];
```

### `parseServiceAccountJson`

**Stability:** stable

From `./crypto/service-account-token.js`.

```ts
export declare function parseServiceAccountJson(json: string): GoogleServiceAccount | null;
```

### `parseSession`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function parseSession(parsed: unknown): JmapSession | null;
```

### `parseStorybookIndex`

**Stability:** experimental

From `./storybook/index.js`.

```ts
export declare function parseStorybookIndex(parsed: unknown): StorybookStory[];
```

### `previewFor`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function previewFor(raw: Record<string, unknown>): string;
```

### `resolveDistributionChannel`

**Stability:** frozen

From `./distribution-channel.js`.

```ts
export declare function resolveDistributionChannel(opts?: ResolveChannelOptions): DistributionChannel | null;
```

### `runContractTests`

**Stability:** frozen

From `./contract-tests.js`.

```ts
export declare function runContractTests(manifest: ExtensionManifest): Promise<void>;
```

### `signAppStoreConnectJwt`

**Stability:** stable

From `./crypto/app-store-connect-jwt.js`.

```ts
export declare function signAppStoreConnectJwt(params: AppStoreConnectJwtParams, nowMs?: number): string;
```

### `signJwt`

**Stability:** stable

From `./crypto/jwt.js`.

```ts
export declare function signJwt(opts: SignJwtOptions): string;
```

### `signManifest`

**Deprecated:** since 1.32.0 — use `signManifest` from `@nimbus-dev/sdk/signing` instead, which has now shipped and implements `docs/spec/signing/v1/manifest-signature.md` §9. The name is the same; the contract is not. It takes a `PrivateJwk` rather than a raw 32-byte seed and returns a `ManifestSignatureEnvelope` (`{ protected, signature }`, both base64url) rather than a base64 string, and it signs the §6 signing input — the protected header and the canonical bytes joined by `.` — not the canonical bytes alone, so the two signatures are not interchangeable. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare function signManifest(manifest: SignedManifestShape, privkey: Uint8Array): Promise<string>;
```

### `signServiceAccountAssertion`

**Stability:** stable

From `./crypto/service-account-token.js`.

```ts
export declare function signServiceAccountAssertion(sa: GoogleServiceAccount, nowMs?: number, scope?: string): string;
```

### `trimTrailingSlash`

**Stability:** experimental

From `./flux-cd/index.js`.

```ts
export declare function trimTrailingSlash(s: string): string;
```

### `validateApiUrl`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function validateApiUrl(candidate: string, allowedBase: string): string;
```

### `validateManifest`

**Stability:** frozen

From `./contract-tests.js`.

```ts
export declare function validateManifest(manifest: unknown): ManifestViolation[];
```

### `verifyManifestSignature`

**Deprecated:** since 1.32.0 — use `verifyManifestSignature` from `@nimbus-dev/sdk/signing` instead, which has now shipped and implements `docs/spec/signing/v1/manifest-signature.md` §8. The name is the same; the contract is not. It takes `(manifest, trustedKeys: readonly Jwk[])` and reads the detached JWS envelope out of `manifest.signature` itself, in place of this function's `(manifest, resolvedPubkey)` over the flat `publisher.key` + `signature` shape. It rejects with a single `SignatureError` carrying one of §10's ten reasons rather than three distinct classes, and it canonicalizes without NFC — see `canonical-json.ts`'s own doc for why that changes the signed bytes. May be removed in 2.0.0, no earlier than the release after next — see docs/DEPRECATION-POLICY.md.

**Stability:** stable

From `./crypto/verify-signature.js`.

```ts
export declare function verifyManifestSignature(manifest: SignedManifestShape, resolvedPubkey: Uint8Array): Promise<void>;
```

### `viewEmail`

**Stability:** frozen

From `./jmap-fastmail/index.js`.

```ts
export declare function viewEmail(raw: unknown): JmapEmailView | null;
```

## `./connector-kit`

39 exports.

### `BearerJsonFetchResult` *(type-only)*

**Stability:** experimental

From `./fetch-bearer-json.js`.

```ts
export type BearerJsonFetchResult = {
    ok: boolean;
    status: number;
    json: unknown;
    text: string;
};
```

### `FieldExtractor` *(type-only)*

**Stability:** stable

From `./search-filter.js`.

```ts
export type FieldExtractor = (item: unknown) => readonly (string | null | undefined)[] | null;
```

### `FilterByQueryOptions` *(type-only)*

**Stability:** stable

From `./search-filter.js`.

```ts
export interface FilterByQueryOptions<T> {
    readonly query: string;
    readonly limit?: number | undefined;
    readonly fields: (item: T) => readonly (string | null | undefined)[] | null;
}
```

### `HttpJsonBodyResponse` *(type-only)*

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export type HttpJsonBodyResponse = {
    ok: boolean;
    status: number;
    json: unknown;
    text: string;
};
```

### `HttpTextResponse` *(type-only)*

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export type HttpTextResponse = {
    ok: boolean;
    status: number;
    text: string;
};
```

### `McpListResult` *(type-only)*

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export type McpListResult = {
    content: Array<{
        type: "text";
        text: string;
    }>;
};
```

### `RegisterSimpleToolFn` *(type-only)*

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export type RegisterSimpleToolFn = (name: string, description: string, inputShape: Record<string, unknown>, handler: (args: unknown) => Promise<McpListResult>) => unknown;
```

### `RestFetchResult` *(type-only)*

**Stability:** experimental

From `./rest-tool-kit.js`.

```ts
export type RestFetchResult = {
    ok: boolean;
    status: number;
    json: unknown;
    text: string;
};
```

### `RestFetcherConfig` *(type-only)*

**Stability:** experimental

From `./rest-tool-kit.js`.

```ts
export type RestFetcherConfig = {

    apiBase: string;

    token: string;

    defaultHeaders?: Record<string, string>;
};
```

### `RestToolRegistrar` *(type-only)*

**Stability:** experimental

From `./rest-tool-kit.js`.

```ts
export type RestToolRegistrar = <T>(name: string, description: string, schema: ZodObjectSchema<T>, handler: (args: T) => Promise<McpListResult>) => void;
```

### `SearchFilter` *(type-only)*

**Stability:** stable

From `./search-filter.js`.

```ts
export type SearchFilter = (rows: readonly unknown[], opts: SearchMatchOptions) => readonly unknown[];
```

### `SearchMatchOptions` *(type-only)*

**Stability:** stable

From `./search-filter.js`.

```ts
export interface SearchMatchOptions {
    readonly query: string;
    readonly limit?: number | undefined;
}
```

### `ZodObjectSchema` *(type-only)*

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export type ZodObjectSchema<T> = {
    readonly shape: Record<string, unknown>;
    safeParse: (args: unknown) => {
        success: true;
        data: T;
    } | {
        success: false;
        error: {
            message: string;
        };
    };
};
```

### `asObjectish`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function asObjectish(value: unknown): Record<string, unknown> | undefined;
```

### `asRecord`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function asRecord(value: unknown): Record<string, unknown> | undefined;
```

### `createRegisterSimpleTool`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function createRegisterSimpleTool(server: unknown): RegisterSimpleToolFn;
```

### `createZodToolRegistrar`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function createZodToolRegistrar(registerSimpleTool: RegisterSimpleToolFn): <T>(name: string, description: string, schema: ZodObjectSchema<T>, handler: (args: T) => Promise<McpListResult>) => void;
```

### `encodeBasicAuthHeader`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function encodeBasicAuthHeader(email: string, token: string): string;
```

### `fetchBearerAuthorizedJson`

**Stability:** experimental

From `./fetch-bearer-json.js`.

```ts
export declare function fetchBearerAuthorizedJson(url: string, token: string, init?: RequestInit, defaultHeaders?: Record<string, string>): Promise<BearerJsonFetchResult>;
```

### `fetchWithTimeout`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs?: number): Promise<Response>;
```

### `fieldsFromKeys`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function fieldsFromKeys(keys: readonly string[], opts?: {
    readonly tags?: boolean;
}): FieldExtractor;
```

### `filterByQuery`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function filterByQuery<T>(items: readonly T[], options: FilterByQueryOptions<T>): T[];
```

### `makeQueryFilter`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function makeQueryFilter(fields: FieldExtractor): (items: readonly unknown[], options: SearchMatchOptions) => unknown[];
```

### `makeRestFetcher`

**Stability:** experimental

From `./rest-tool-kit.js`.

```ts
export declare function makeRestFetcher(cfg: RestFetcherConfig): (pathOrUrl: string, init?: RequestInit) => Promise<RestFetchResult>;
```

### `makeRestToolRegistrar`

**Stability:** experimental

From `./rest-tool-kit.js`.

```ts
export declare function makeRestToolRegistrar(cfg: {
    registrar: RestToolRegistrar;
    tokenEnv: string;
    serviceLabel: string;
    fetch: (token: string, pathOrUrl: string, init?: RequestInit) => Promise<HttpJsonBodyResponse>;

    snippetMax?: number;
}): <T>(name: string, description: string, schema: ZodObjectSchema<T>, buildPath: (args: T) => string, buildInit?: (args: T) => RequestInit) => void;
```

### `matchesResult`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function matchesResult(rows: unknown, filter: SearchFilter, opts: SearchMatchOptions): McpListResult;
```

### `mcpJsonResult`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function mcpJsonResult(data: unknown): McpListResult;
```

### `mcpJsonResultFromTextIfOk`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function mcpJsonResultFromTextIfOk(serviceLabel: string, res: HttpTextResponse, options?: {
    maxSnippet?: number;
    jsonParseErrorMessage?: string;
}): McpListResult;
```

### `mcpJsonResultIfOk`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function mcpJsonResultIfOk(serviceLabel: string, res: HttpJsonBodyResponse, snippetMax?: number): McpListResult;
```

### `nestedString`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function nestedString(root: Record<string, unknown>, path: readonly string[]): string;
```

### `parseJsonTextIfOk`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function parseJsonTextIfOk(serviceLabel: string, res: HttpTextResponse, maxSnippet?: number): unknown;
```

### `putOptionalBoolean`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function putOptionalBoolean(body: Record<string, unknown>, key: string, value: boolean | undefined): void;
```

### `putOptionalNonEmptyString`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function putOptionalNonEmptyString(body: Record<string, unknown>, key: string, value: string | undefined): void;
```

### `registerZodTool`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function registerZodTool<T>(registerSimpleTool: RegisterSimpleToolFn, name: string, description: string, schema: ZodObjectSchema<T>, handler: (args: T) => Promise<McpListResult>): void;
```

### `requireProcessEnv`

**Stability:** stable

From `./mcp-tool-kit.js`.

```ts
export declare function requireProcessEnv(envVarName: string): string;
```

### `resolveUrlWithBase`

**Stability:** frozen

From `./fetch-bearer-json.js`.

```ts
export declare function resolveUrlWithBase(baseUrl: string, pathOrUrl: string): string;
```

### `stringField`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function stringField(row: Record<string, unknown>, key: string): string;
```

### `tagNamesFromObjects`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function tagNamesFromObjects(row: Record<string, unknown>): string;
```

### `tagText`

**Stability:** stable

From `./search-filter.js`.

```ts
export declare function tagText(row: Record<string, unknown>): string;
```

## `./diagnostics`

24 exports.

### `DIAGNOSTIC_CORRELATION_ID_PATTERN`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_CORRELATION_ID_PATTERN: RegExp;
```

### `DIAGNOSTIC_FIELD_KEY_PATTERN`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_FIELD_KEY_PATTERN: RegExp;
```

### `DIAGNOSTIC_KINDS`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_KINDS: readonly ["diagnostic", "audit"];
```

### `DIAGNOSTIC_LEVELS`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_LEVELS: readonly ["debug", "info", "warn", "error"];
```

### `DIAGNOSTIC_MAX_FIELDS`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_MAX_FIELDS = 16;
```

### `DIAGNOSTIC_NAME_PATTERN`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_NAME_PATTERN: RegExp;
```

### `DIAGNOSTIC_TS_PATTERN`

**Stability:** frozen

From `./event.js`.

```ts
export declare const DIAGNOSTIC_TS_PATTERN: RegExp;
```

### `DiagnosticEmit` *(type-only)*

**Stability:** experimental

From `./emitter.js`.

```ts
export type DiagnosticEmit = (line: string) => void | Promise<void>;
```

### `DiagnosticEmitter` *(type-only)*

**Stability:** experimental

From `./emitter.js`.

```ts
export interface DiagnosticEmitter {
    debug(event: string, detail: EmitDetail): Promise<EmitResult>;
    info(event: string, detail: EmitDetail): Promise<EmitResult>;
    warn(event: string, detail: EmitDetail): Promise<EmitResult>;
    error(event: string, detail: EmitDetail): Promise<EmitResult>;

    audit(event: string, detail: EmitDetail): Promise<EmitResult>;
}
```

### `DiagnosticEncodeReason` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export type DiagnosticEncodeReason = "not-object" | "unknown-member" | "invalid-ts" | "invalid-level" | "invalid-extension-id" | "invalid-event" | "invalid-kind" | "invalid-correlation-id" | "invalid-fields" | "invalid-field-key" | "invalid-field-value" | "too-many-fields" | "invalid-error" | "line-too-long";
```

### `DiagnosticError` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export interface DiagnosticError {
    code: string;
    retriable?: boolean;
}
```

### `DiagnosticEvent` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export interface DiagnosticEvent {
    ts: string;
    level: DiagnosticLevel;
    extensionId: string;
    event: string;
    kind?: DiagnosticKind;
    correlationId?: string;
    fields?: Record<string, number | boolean>;
    error?: DiagnosticError;
}
```

### `DiagnosticKind` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export type DiagnosticKind = (typeof DIAGNOSTIC_KINDS)[number];
```

### `DiagnosticLevel` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export type DiagnosticLevel = (typeof DIAGNOSTIC_LEVELS)[number];
```

### `DiagnosticParseReason` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export type DiagnosticParseReason = Exclude<DiagnosticEncodeReason, "line-too-long"> | "not-json" | "wrong-message";
```

### `EmitDetail` *(type-only)*

**Stability:** experimental

From `./emitter.js`.

```ts
export interface EmitDetail {
    ts: string;
    correlationId?: string;
    fields?: Record<string, number | boolean>;
    error?: DiagnosticError;
}
```

### `EmitResult` *(type-only)*

**Stability:** experimental

From `./emitter.js`.

```ts
export type EmitResult = EncodeResult | {
    readonly ok: false;
    readonly reason: "sink-failed";
    readonly path: "";
};
```

### `EncodeResult` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export type EncodeResult = {
    readonly ok: true;
    readonly line: string;
} | {
    readonly ok: false;
    readonly reason: DiagnosticEncodeReason;
    readonly path: string;
};
```

### `ParseResult` *(type-only)*

**Stability:** frozen

From `./event.js`.

```ts
export type ParseResult = {
    readonly ok: true;
    readonly event: DiagnosticEvent;
} | {
    readonly ok: false;
    readonly reason: DiagnosticParseReason;
    readonly path: string;
};
```

### `createEmitter`

**Stability:** experimental

From `./emitter.js`.

```ts
export declare function createEmitter(extensionId: string, emit: DiagnosticEmit): DiagnosticEmitter;
```

### `encodeDiagnostic`

**Stability:** frozen

From `./event.js`.

```ts
export declare function encodeDiagnostic(eventInput: unknown): EncodeResult;
```

### `isDiagnosticEvent`

**Stability:** frozen

From `./event.js`.

```ts
export declare function isDiagnosticEvent(value: unknown): value is DiagnosticEvent;
```

### `meetsLevel`

**Stability:** frozen

From `./event.js`.

```ts
export declare function meetsLevel(level: DiagnosticLevel, threshold: DiagnosticLevel): boolean;
```

### `parseDiagnostic`

**Stability:** frozen

From `./event.js`.

```ts
export declare function parseDiagnostic(line: string): ParseResult;
```

## `./ipc`

14 exports.

### `HELLO_MESSAGE`

**Stability:** frozen

From `./hello.js`.

```ts
export declare const HELLO_MESSAGE = "hello";
```

### `HandshakeIo` *(type-only)*

**Stability:** frozen

From `./handshake.js`.

```ts
export interface HandshakeIo {
    read(): Promise<Uint8Array | null>;
    write(chunk: Uint8Array): Promise<void>;
}
```

### `HandshakeOptions` *(type-only)*

**Stability:** frozen

From `./handshake.js`.

```ts
export interface HandshakeOptions {

    readonly localVersions?: readonly string[];

    readonly reader?: NdjsonLineReader;
}
```

### `HandshakeRefusalReason` *(type-only)*

**Stability:** frozen

From `./handshake.js`.

```ts
export type HandshakeRefusalReason = HelloRefusalReason | "no-common-version";
```

### `HandshakeResult` *(type-only)*

**Stability:** frozen

From `./handshake.js`.

```ts
export type HandshakeResult = {
    readonly ok: true;
    readonly version: string;
    readonly pending: readonly string[];
} | {
    readonly ok: false;
    readonly reason: HandshakeRefusalReason;
    readonly pending: readonly string[];
};
```

### `HelloParseResult` *(type-only)*

**Stability:** frozen

From `./hello.js`.

```ts
export type HelloParseResult = {
    readonly ok: true;
    readonly contractVersions: readonly string[];
} | {
    readonly ok: false;
    readonly reason: HelloRefusalReason;
};
```

### `HelloRefusalReason` *(type-only)*

**Stability:** frozen

From `./hello.js`.

```ts
export type HelloRefusalReason = "not-json" | "not-object" | "wrong-message" | "missing-versions" | "empty-versions" | "invalid-version" | "duplicate-version";
```

### `IPC_MAX_LINE_BYTES`

**Stability:** frozen

From `./ndjson-line-reader.js`.

```ts
export declare const IPC_MAX_LINE_BYTES: number;
```

### `NdjsonFlushResult` *(type-only)*

**Stability:** frozen

From `./ndjson-line-reader.js`.

```ts
export type NdjsonFlushResult = {
    frames: string[];

    truncated: boolean;
};
```

### `NdjsonLineReader`

**Stability:** frozen

From `./ndjson-line-reader.js`.

```ts
export declare class NdjsonLineReader {
    private readonly lineLimitCtor;

    private readonly decoder;
    private pending;
    private latched;

    private streamStarted;
    constructor(opts?: NdjsonLineReaderOptions);
    private throwLineTooLong;
    private failIfLatched;

    private decode;
    push(chunk: Uint8Array): string[];

    flushFrames(): NdjsonFlushResult;
    flush(): string[];
}
```

### `NdjsonLineReaderOptions` *(type-only)*

**Stability:** frozen

From `./ndjson-line-reader.js`.

```ts
export type NdjsonLineReaderOptions = {

    lineLimitError?: new (message: string) => Error;
};
```

### `encodeHello`

**Stability:** frozen

From `./hello.js`.

```ts
export declare function encodeHello(versions: readonly string[]): string;
```

### `parseHello`

**Stability:** frozen

From `./hello.js`.

```ts
export declare function parseHello(frame: string): HelloParseResult;
```

### `performHandshake`

**Stability:** frozen

From `./handshake.js`.

```ts
export declare function performHandshake(io: HandshakeIo, options?: HandshakeOptions): Promise<HandshakeResult>;
```

## `./mcp-server`

38 exports.

### `LEGACY_PROTOCOL_VERSIONS`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const LEGACY_PROTOCOL_VERSIONS: readonly string[];
```

### `MCP_ERROR_CODES`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const MCP_ERROR_CODES: {
    readonly parseError: -32700;
    readonly invalidRequest: -32600;
    readonly methodNotFound: -32601;
    readonly invalidParams: -32602;
    readonly internalError: -32603;

    readonly unsupportedProtocolVersion: -32022;
};
```

### `MCP_STATE_REASONS`

**Stability:** experimental

From `./state.js`.

```ts
export declare const MCP_STATE_REASONS: readonly McpStateReason[];
```

### `META_CLIENT_CAPABILITIES`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const META_CLIENT_CAPABILITIES = "io.modelcontextprotocol/clientCapabilities";
```

### `META_CLIENT_INFO`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const META_CLIENT_INFO = "io.modelcontextprotocol/clientInfo";
```

### `META_PROTOCOL_VERSION`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const META_PROTOCOL_VERSION = "io.modelcontextprotocol/protocolVersion";
```

### `META_SERVER_INFO`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const META_SERVER_INFO = "io.modelcontextprotocol/serverInfo";
```

### `MODERN_PROTOCOL_VERSION`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare const MODERN_PROTOCOL_VERSION = "2026-07-28";
```

### `McpConnectOptions` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpConnectOptions {

    legacy?: "serve" | "reject";

    legacyInputTimeoutMs?: number;
}
```

### `McpConnection` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpConnection {

    receive(message: unknown): Promise<void>;

    close(): void;

    readonly era: McpEra | undefined;
}
```

### `McpContentBlock` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export type McpContentBlock = {
    type: string;
    [key: string]: unknown;
};
```

### `McpEra` *(type-only)*

**Stability:** experimental

From `./protocol.js`.

```ts
export type McpEra = "modern" | "legacy";
```

### `McpImplementation` *(type-only)*

**Stability:** experimental

From `./protocol.js`.

```ts
export interface McpImplementation {
    name: string;
    version: string;
    title?: string;
}
```

### `McpInputRequest` *(type-only)*

**Stability:** experimental

From `./input.js`.

```ts
export interface McpInputRequest {
    method: "elicitation/create";
    params: McpJsonObject;
}
```

### `McpInputRequired`

**Stability:** experimental

From `./input.js`.

```ts
export declare class McpInputRequired {
    readonly inputRequests: Readonly<Record<string, McpInputRequest>> | undefined;
    readonly requestState: string | undefined;
    constructor(init: McpInputRequiredInit);
}
```

### `McpInputRequiredInit` *(type-only)*

**Stability:** experimental

From `./input.js`.

```ts
export interface McpInputRequiredInit {
    inputRequests?: Record<string, McpInputRequest>;

    requestState?: string;
}
```

### `McpJsonObject` *(type-only)*

**Stability:** experimental

From `./protocol.js`.

```ts
export type McpJsonObject = {
    [key: string]: unknown;
};
```

### `McpOutgoingMessage` *(type-only)*

**Stability:** experimental

From `./protocol.js`.

```ts
export type McpOutgoingMessage = {
    jsonrpc: "2.0";
    id: McpRequestId | null;
    result: McpJsonObject;
} | {
    jsonrpc: "2.0";
    id: McpRequestId | null;
    error: {
        code: number;
        message: string;
        data?: McpJsonObject;
    };
} | {
    jsonrpc: "2.0";
    id: string;
    method: string;
    params: McpJsonObject;
};
```

### `McpRequestId` *(type-only)*

**Stability:** experimental

From `./protocol.js`.

```ts
export type McpRequestId = string | number;
```

### `McpServer` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpServer {
    readonly info: McpImplementation;

    tool(definition: McpTool): void;

    removeTool(name: string): boolean;

    connect(send: (message: McpOutgoingMessage) => void, options?: McpConnectOptions): McpConnection;
}
```

### `McpServerOptions` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpServerOptions {
    name: string;
    version: string;
    title?: string;
    instructions?: string;

    tools?: (ctx: McpToolsContext) => readonly McpTool[] | Promise<readonly McpTool[]>;

    toolsCache?: {
        ttlMs: number;
        cacheScope: "public" | "private";
    };

    legacyInputShim?: boolean;
}
```

### `McpStateError`

**Stability:** experimental

From `./state.js`.

```ts
export declare class McpStateError extends Error {
    readonly reason: McpStateReason;
    constructor(reason: McpStateReason);
}
```

### `McpStateReason` *(type-only)*

**Stability:** experimental

From `./state.js`.

```ts
export type McpStateReason = "malformed" | "bad-mac" | "expired" | "mismatch";
```

### `McpTool` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpTool {
    name: string;
    title?: string;
    description: string;
    inputSchema: McpJsonObject;
    annotations?: McpJsonObject;

    handler(args: unknown, ctx: McpToolContext): Promise<McpToolResult | McpInputRequired> | McpToolResult | McpInputRequired;
}
```

### `McpToolContext` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpToolContext {
    readonly era: McpEra;
    readonly protocolVersion: string;

    readonly clientInfo?: McpImplementation;
    readonly clientCapabilities: McpJsonObject;

    readonly signal: AbortSignal;

    readonly inputResponses?: McpJsonObject;

    readonly requestState?: string;
}
```

### `McpToolError`

**Stability:** experimental

From `./server.js`.

```ts
export declare class McpToolError extends Error {
    constructor(message: string);
}
```

### `McpToolResult` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpToolResult {
    content: McpContentBlock[];

    isError?: boolean;
    structuredContent?: McpJsonObject;
}
```

### `McpToolsContext` *(type-only)*

**Stability:** experimental

From `./server.js`.

```ts
export interface McpToolsContext {

    readonly purpose: "list" | "call";
    readonly era: McpEra;

    readonly protocolVersion: string;

    readonly clientInfo?: McpImplementation;

    readonly clientCapabilities: McpJsonObject;
}
```

### `OpenStateOptions` *(type-only)*

**Stability:** experimental

From `./state.js`.

```ts
export interface OpenStateOptions {
    principal: string;
    requestDigest: string;
    now?: () => number;
}
```

### `SealStateOptions` *(type-only)*

**Stability:** experimental

From `./state.js`.

```ts
export interface SealStateOptions {

    principal: string;

    ttlMs: number;

    requestDigest: string;

    now?: () => number;
}
```

### `ServeStdioOptions` *(type-only)*

**Stability:** experimental

From `./stdio.js`.

```ts
export interface ServeStdioOptions extends McpConnectOptions {

    input?: AsyncIterable<Uint8Array>;

    write?: (line: string) => void;

    signal?: AbortSignal;
}
```

### `createMcpServer`

**Stability:** experimental

From `./server.js`.

```ts
export declare function createMcpServer(options: McpServerOptions): McpServer;
```

### `inputRequired`

**Stability:** experimental

From `./input.js`.

```ts
export declare const inputRequired: ((init: McpInputRequiredInit) => McpInputRequired) & {

    elicit: typeof elicit;
};
```

### `isMcpJsonObject`

**Stability:** experimental

From `./protocol.js`.

```ts
export declare function isMcpJsonObject(value: unknown): value is McpJsonObject;
```

### `openState`

**Stability:** experimental

From `./state.js`.

```ts
export declare function openState(key: Uint8Array, sealed: unknown, options: OpenStateOptions): unknown;
```

### `requestDigest`

**Stability:** experimental

From `./state.js`.

```ts
export declare function requestDigest(toolName: string, args: unknown): string;
```

### `sealState`

**Stability:** experimental

From `./state.js`.

```ts
export declare function sealState(key: Uint8Array, payload: unknown, options: SealStateOptions): string;
```

### `serveStdio`

**Stability:** experimental

From `./stdio.js`.

```ts
export declare function serveStdio(server: McpServer, options?: ServeStdioOptions): Promise<void>;
```

## `./signing`

21 exports.

### `CANONICALIZATION_REASONS`

**Stability:** experimental

From `./canonical-json.js`.

```ts
export declare const CANONICALIZATION_REASONS: readonly CanonicalizationReason[];
```

### `CanonicalizationError`

**Stability:** experimental

From `./canonical-json.js`.

```ts
export declare class CanonicalizationError extends Error {
    readonly name = "CanonicalizationError";
    readonly reason: CanonicalizationReason;
    constructor(reason: CanonicalizationReason);
}
```

### `CanonicalizationReason` *(type-only)*

**Stability:** experimental

From `./canonical-json.js`.

```ts
export type CanonicalizationReason = "non-integer-number" | "number-out-of-range" | "unsupported-type" | "nesting-too-deep" | "lone-surrogate";
```

### `Jwk` *(type-only)*

**Stability:** experimental

From `./jwk.js`.

```ts
export interface Jwk {
    readonly kty: string;
    readonly crv: string;
    readonly x: string;
    readonly [member: string]: unknown;
}
```

### `ManifestSignatureEnvelope` *(type-only)*

**Stability:** experimental

From `./manifest-signature.js`.

```ts
export interface ManifestSignatureEnvelope {
    readonly protected: string;
    readonly signature: string;
}
```

### `PrivateJwk` *(type-only)*

**Stability:** experimental

From `./jwk.js`.

```ts
export interface PrivateJwk extends Jwk {
    readonly d: string;
}
```

### `ProtectedHeader` *(type-only)*

**Stability:** experimental

From `./jws.js`.

```ts
export interface ProtectedHeader {

    readonly alg?: string;
    readonly kid: string;
}
```

### `SIGNATURE_REASONS`

**Stability:** experimental

From `./errors.js`.

```ts
export declare const SIGNATURE_REASONS: readonly SignatureReason[];
```

### `SignatureError`

**Stability:** experimental

From `./errors.js`.

```ts
export declare class SignatureError extends Error {
    readonly reason: SignatureReason;

    readonly canonicalizationReason?: CanonicalizationReason;
    constructor(reason: SignatureReason, options?: {
        canonicalizationReason?: CanonicalizationReason;
        cause?: unknown;
    });
}
```

### `SignatureReason` *(type-only)*

**Stability:** experimental

From `./errors.js`.

```ts
export type SignatureReason = "envelope-malformed" | "base64url-invalid" | "protected-malformed" | "crit-unsupported" | "protected-unknown-member" | "kid-unknown" | "key-unsupported" | "alg-unsupported" | "canonicalization-failed" | "signature-invalid";
```

### `base64urlDecode`

**Stability:** experimental

From `./base64url.js`.

```ts
export declare function base64urlDecode(s: string): Uint8Array;
```

### `base64urlEncode`

**Stability:** experimental

From `./base64url.js`.

```ts
export declare function base64urlEncode(bytes: Uint8Array): string;
```

### `canonicalize`

**Stability:** experimental

From `./canonical-json.js`.

```ts
export declare function canonicalize(value: unknown): string;
```

### `canonicalizeManifest`

**Stability:** experimental

From `./canonical-json.js`.

```ts
export declare function canonicalizeManifest(manifest: object): Uint8Array;
```

### `encodeProtectedHeader`

**Stability:** experimental

From `./jws.js`.

```ts
export declare function encodeProtectedHeader(header: ProtectedHeader): string;
```

### `generateSigningKey`

**Stability:** experimental

From `./manifest-signature.js`.

```ts
export declare function generateSigningKey(): Promise<{
    privateKey: PrivateJwk;
    publicKey: Jwk;
}>;
```

### `jwkThumbprint`

**Stability:** experimental

From `./jwk.js`.

```ts
export declare function jwkThumbprint(jwk: Jwk): Promise<string>;
```

### `parseProtectedHeader`

**Stability:** experimental

From `./jws.js`.

```ts
export declare function parseProtectedHeader(b64url: string): ProtectedHeader;
```

### `signManifest`

**Stability:** experimental

From `./manifest-signature.js`.

```ts
export declare function signManifest(manifest: object, privateKey: PrivateJwk): Promise<ManifestSignatureEnvelope>;
```

### `signingInput`

**Stability:** experimental

From `./jws.js`.

```ts
export declare function signingInput(protectedB64url: string, canonicalBytes: Uint8Array): Uint8Array;
```

### `verifyManifestSignature`

**Stability:** experimental

From `./manifest-signature.js`.

```ts
export declare function verifyManifestSignature(manifest: object, trustedKeys: readonly Jwk[]): Promise<void>;
```

## `./sync`

12 exports.

### `CredentialsManifestBlock`

**Stability:** experimental

From `(local)`.

```ts
export type CredentialsManifestBlock = Record<string, {
    env: string;
}>;
```

### `RESERVED_TOOL_PREFIX`

**Stability:** experimental

From `(local)`.

```ts
export declare const RESERVED_TOOL_PREFIX = "__nimbus_";
```

### `SYNC_CONTRACT_VERSION`

**Stability:** experimental

From `(local)`.

```ts
export declare const SYNC_CONTRACT_VERSION = "1";
```

### `SYNC_TOOL_NAME`

**Stability:** experimental

From `(local)`.

```ts
export declare const SYNC_TOOL_NAME = "__nimbus_sync";
```

### `SyncCapableManifestFields`

**Stability:** experimental

From `(local)`.

```ts
export interface SyncCapableManifestFields {
    sync?: {
        contract: "1";

        intervalSeconds: number;

        itemTypes: string[];
    };
    credentials?: CredentialsManifestBlock;
}
```

### `SyncDepth`

**Stability:** experimental

From `(local)`.

```ts
export type SyncDepth = "metadata_only" | "summary" | "full";
```

### `SyncItem`

**Stability:** experimental

From `(local)`.

```ts
export type SyncItem = {
    type: string;
    externalId: string;
    title: string;
    url?: string | null;
    canonicalUrl?: string | null;
    modifiedAt: number;
    metadata: Record<string, unknown>;
} & ({
    bodyPreview?: string;
    body?: undefined;
    bodyTruncated?: undefined;
} | {
    body: string;
    bodyPreview?: undefined;
    bodyTruncated?: boolean;
});
```

### `SyncManifestBlock`

**Stability:** experimental

From `(local)`.

```ts
export type SyncManifestBlock = NonNullable<SyncCapableManifestFields["sync"]>;
```

### `SyncRequest`

**Stability:** experimental

From `(local)`.

```ts
export interface SyncRequest {

    cursor: string | null;
    depth: SyncDepth;
    historyFloorMs?: number;
}
```

### `SyncResponse`

**Stability:** experimental

From `(local)`.

```ts
export type SyncResponse = {
    status: "ok";
    items: SyncItem[];
    cursor: string | null;
    hasMore: boolean;
} | {
    status: "rate_limited";
    retryAfterMs?: number;
} | {
    status: "unauthenticated";
};
```

### `SyncValidation`

**Stability:** experimental

From `(local)`.

```ts
export type SyncValidation = {
    ok: true;
    value: SyncResponse;
} | {
    ok: false;
    reason: string;
};
```

### `validateSyncResponse`

**Stability:** experimental

From `(local)`.

```ts
export declare function validateSyncResponse(raw: unknown): SyncValidation;
```

## `./testing`

3 exports.

### `MockGateway`

**Stability:** stable

From `(local)`.

```ts
export declare class MockGateway {
    callTool(_toolName: string, _input: Record<string, unknown>): Promise<unknown>;
}
```

### `expectNoRejectedDiagnostics`

**Stability:** stable

From `./diagnostics-assert.js`.

```ts
export declare function expectNoRejectedDiagnostics(results: readonly EmitResult[]): void;
```

### `runSandboxContractTests`

**Stability:** frozen

From `./sandbox-contract.js`.

```ts
export declare function runSandboxContractTests(manifestPath: string, opts?: RunSandboxContractTestsOptions): Promise<void>;
```
