# TypeScript surface (the `exports` map)

One of the [background pages](../CONTRIBUTING.md#background-pages): why this part has the shape it has.
The rules every change must follow are in [CLAUDE.md](../../CLAUDE.md).

- `.` (`sdks/typescript/src/index.ts`) — the main contract: connector/extension types,
  the Plugin API v1 surface, `server`, `contract-version`, `hitl-request`, `item-types`,
  `contract-tests`, `distribution-channel`, `audit-logger`, `icalendar`, and the `agents` /
  `crypto` / `data-profile` / `jmap-fastmail` / `flux-cd` / `storybook` helper modules.
- `./testing` (`sdks/typescript/src/testing/index.ts`) — contract-test + sandbox-probe
  utilities connectors use in their own test suites.
- `./ipc` (`sdks/typescript/src/ipc/index.ts`) — the NDJSON line-reader + IPC framing
  helpers.
- `./connector-kit` (`sdks/typescript/src/connector-kit/index.ts`) — helpers for
  hand-rolled MCP connectors: `createRegisterSimpleTool` / `registerZodTool`,
  `mcpJsonResult` and its variants, `makeRestFetcher` / `makeRestToolRegistrar` (the
  Bearer-auth REST fetcher, with `resolveUrlWithBase` as its SSRF chokepoint), and the
  search kit from `connector-kit/search-filter` (`filterByQuery`, `makeQueryFilter`,
  `matchesResult`, `stringField`, `tagText` and five more), shipped from this entry
  point since `1.15.0`. Still dependency-free — `ZodObjectSchema` is a structural type,
  not an import of `zod`. The generated connector template imports from here.
- `./diagnostics` (`sdks/typescript/src/diagnostics/index.ts`) — the diagnostics /
  telemetry contract v0: `encodeDiagnostic` / `parseDiagnostic` / `isDiagnosticEvent` /
  `meetsLevel` and the `DiagnosticEvent` envelope types, plus `createEmitter` and the
  `DiagnosticEmit` / `DiagnosticEmitter` sink types. A separate entry point because
  diagnostics is a separate contract, normatively specified at
  `docs/spec/diagnostics/v1/diagnostics.md` with its own conformance corpus. It is the
  structural replacement for `createScopedAuditLogger`'s free-form payload, which
  `audit-logger` now marks `@deprecated` (since `1.16.0`, removal no earlier than
  `2.0.0`).
- `./signing` (`sdks/typescript/src/signing/index.ts`) — manifest canonicalization
  **and the detached JWS envelope built on top of it**, both now shipped. Canonicalization
  is `canonicalize` / `canonicalizeManifest` / `CanonicalizationError` /
  `CanonicalizationReason` / `CANONICALIZATION_REASONS`, specified at
  `docs/spec/signing/v1/canonical-json.md`. The envelope is `base64urlEncode` /
  `base64urlDecode`, `jwkThumbprint` with `Jwk` / `PrivateJwk`, `encodeProtectedHeader` /
  `parseProtectedHeader` / `signingInput` with `ProtectedHeader`, and
  `signManifest` / `verifyManifestSignature` / `generateSigningKey` with
  `ManifestSignatureEnvelope` — rejecting with one `SignatureError` whose `reason` comes
  from the closed ten in `SIGNATURE_REASONS`, specified at
  `docs/spec/signing/v1/manifest-signature.md`. **Two specs, one entry point**: the
  envelope's §10 token set is deliberately independent of `CanonicalizationReason` —
  §9's `canonicalization-failed` *wraps* that set rather than absorbing it, so a consumer
  switching on one never has to learn the other. A separate entry point because signing is
  a separate contract, governed by
  [RFC-0020](../rfcs/0020-manifest-signing.md).
- `./sync` (`sdks/typescript/src/sync/index.ts`) — the sync contract v1: `SYNC_CONTRACT_VERSION`,
  `SYNC_TOOL_NAME` (`__nimbus_sync`; every `__nimbus_` tool name is reserved to the gateway),
  the `SyncRequest` / `SyncItem` / `SyncResponse` types and `validateSyncResponse`. Normatively
  specified at `docs/spec/sync/v1/sync.md`, with a valid/invalid corpus beside it at
  `docs/spec/sync/v1/corpus/` that the module's own test exercises (TypeScript only; it is not
  one of the published conformance corpora under `docs/spec/conformance/v1/`). `experimental`.
  The gateway does not import it.
- `./mcp-server` (`sdks/typescript/src/mcp-server/index.ts`) — an MCP server layer for stdio that
  serves two protocol eras from one process: the stateless revision `2026-07-28` and the
  `initialize` handshake of `2025-11-25` and the three revisions before it. `createMcpServer`
  (a tool registry, static or read from a function at every call), `server.connect` (the
  transport-neutral router, whose era is latched by the connection's first request),
  `serveStdio`, `McpToolError` and the protocol constants. Dependency-free: the wire is
  implemented on `NdjsonLineReader`, and the upstream MCP SDK is not imported. Normatively
  specified at `docs/spec/mcp-server/v1/mcp-server.md` with the `mcp-server` conformance corpus;
  TypeScript only, by [RFC-0021](../rfcs/0021-mcp-server-layer.md). `experimental`. This
  makes it an **eight**-entry `exports` map.

Changing an exported type is a semver-relevant change — Conventional Commits drive
the release-please bump.

**Every export also carries a [stability tier](../rfcs/0015-tiered-stability.md)** —
`frozen`, `stable`, or `experimental` — declared with a `/** @moduleStability <tier> */`
JSDoc tag on the module, and overridable per export with `/** @stability <tier> */` on
that export's own JSDoc (used by exactly one export today: `resolveUrlWithBase`, tiered
`frozen` inside the otherwise-`experimental` `connector-kit/fetch-bearer-json.js`).
There is **no default tier** — `api-surface.ts` throws, naming the module, if a reachable
module has neither tag, which is what makes the rule load-bearing rather than aspirational.
A published module may be divided into a folder of its own name, leaving the original path as
a facade of named re-exports (`contract-tests.ts`, `mcp-server/server.ts`,
`diagnostics/event.ts`, `agents/brief-types.ts`). The barrels keep naming the facade, so the
golden, the capability pages and the smoke calls do not change; `api-surface.ts` follows the
facade's re-exports and takes each tier from the module that **declares** the export, so every
file in the folder needs its own tag. `export *` is not followed.
`bun run api:surface` projects the resolved tier into `docs/api-surface.md` as its own
`**Stability:** <tier>` line under each export's heading — not the inline
`` — **tier** — from `<module>` `` form the [Python](./python-surface.md) and
[Go](./go-surface.md) goldens use; the guard's parser has two different code paths keyed on
exactly this distinction.

## A tier tag directly above an `import` can vanish

**A `@moduleStability` tag in a comment attached directly to an `import` is silently
dropped from the emitted `.d.ts` if `tsc` elides that import.** `tsc` emits an import's
attached leading comment only when the import itself survives into the declaration
output; an import with no surviving reference is elided, and the comment goes with it.
Measured on TypeScript 7.0.2: the comment is lost only when nothing separates it from the
import. With a blank line in between it is emitted as a detached comment, and it survives
even when the import is elided. This has happened twice:

- On `src/diagnostics/event.ts` during RFC-0015's implementation. It was fixed by moving
  the tag above the first *export*; the `@moduleStability frozen` line at
  `sdks/typescript/src/diagnostics/event.ts` is that fix.
- On `diagnostics/emitter.ts`, whose module docblock sat directly on its imports. It
  gained an `../internal/snapshot.js` import, which Biome sorts first and `tsc` elides,
  and `api-surface.ts` threw for `createEmitter` until the tag moved above the first
  export. The rest of the docblock was being dropped from the `.d.ts` the same way, so a
  blank line now separates it from the imports.

One module is still exposed in the same way: `testing/diagnostics-assert.ts`'s docblock
sits directly on `import type { EmitResult }`, which survives only because `EmitResult`
appears in a declaration. `agents/brief-guards.ts` and `connector-kit/search-filter.ts` keep
their tags because a blank line separates each tag from the imports below it. A tag that
is not in the file's FIRST comment block has been dropped this way even with blank lines
around it, so a file with a header comment puts the tag inside that block.
Prefer placing `@moduleStability` immediately above the module's first export. **This
is survivable, not silent, only because there is no default tier**: a dropped tag
makes `api-surface.ts` throw and name the module, rather than the module quietly
resolving to some fallback — the load-bearing reason the no-default rule exists.
