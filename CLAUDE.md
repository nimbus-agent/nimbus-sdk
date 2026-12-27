# Nimbus SDK — Claude Code Context

## What this is

`@nimbus-dev/sdk` is the **MIT-licensed, dependency-free** TypeScript authoring
contract that first-party and third-party Nimbus **MCP connectors / extensions**
compile against. It ships types, small pure helpers, and test utilities — no
runtime dependencies, no I/O on import, no stored credentials. The gateway, Vault, HITL gate, and
connector sandbox all live in the [Nimbus](https://github.com/nimbus-agent/Nimbus)
monorepo, **not** here.

This repo mirrors the `nimbus-vscode` / `nimbus-web-clipper` satellite template
(own CI, Biome, Sonar, release-please, MIT) and releases on its own clock. It was
extracted from `Nimbus/packages/sdk` and is now the source of truth for the
published package.

## Public surface (the `exports` map)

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
  [RFC-0020](./docs/rfcs/0020-manifest-signing.md).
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
  TypeScript only, by [RFC-0021](./docs/rfcs/0021-mcp-server-layer.md). `experimental`. This
  makes it an **eight**-entry `exports` map.

Changing an exported type is a semver-relevant change — Conventional Commits drive
the release-please bump.

**Every export also carries a [stability tier](./docs/rfcs/0015-tiered-stability.md)** —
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
`` — **tier** — from `<module>` `` form Python's and Go's goldens use (see below); the
guard's parser has two different code paths keyed on exactly this distinction.

## Python surface (nine import roots, deliberately)

- `nimbus_sdk` (`sdks/python/src/nimbus_sdk/__init__.py`) — the contract-version
  constants, the negotiation algorithm, and `load_schema` / `load_corpus` / `spec_root`.
- `nimbus_sdk.ipc` (`sdks/python/src/nimbus_sdk/ipc/`) — `hello.py` (`encode_hello`,
  `parse_hello`, `HELLO_MESSAGE`, `HelloOk`, `HelloRefused`, `HelloResult`), `ndjson.py`
  (`NdjsonLineReader`, `FlushResult`, `FrameTooLongError`, `IPC_MAX_LINE_BYTES`), and
  `handshake.py` (`perform_handshake`, `HandshakeIO`, `HandshakeOk`, `HandshakeRefused`,
  `HandshakeResult`) — the one exchange this package performs end to end. It is
  **synchronous** where TypeScript's `performHandshake` is async, which with the
  `isinstance`-vs-tagged-union split is one of the three ways the bindings differ
  *behaviorally* — and one of the two that are deliberate. Go's handshake is synchronous
  too, which makes this a majority rather than a split. See the inventory below.
- `nimbus_sdk.diagnostics` (`sdks/python/src/nimbus_sdk/diagnostics/`) — the Python
  binding of `docs/spec/diagnostics/v1/diagnostics.md`: `encode_diagnostic`,
  `parse_diagnostic`, `meets_level`, `DIAGNOSTIC_KINDS`, `DIAGNOSTIC_LEVELS`, and the
  `EncodeOk` / `EncodeRejected` / `ParseOk` / `ParseRejected` result types, plus a
  Python-only `format_timestamp` helper. It runs the same `diagnostics` conformance
  corpus as TypeScript, byte-identically.
- `nimbus_sdk.connector_kit` (`sdks/python/src/nimbus_sdk/connector_kit/`) — the Python
  binding of `@nimbus-dev/sdk/connector-kit`'s batteries for hand-rolled MCP connectors.
  Shipment 1 ships the pure core, six modules: `errors.py` (the `ConnectorKitError`
  taxonomy — `UrlResolutionError`, `MissingEnvError`, `HttpStatusError`), `urls.py`
  (`resolve_url_with_base`, the SSRF chokepoint, binding
  `docs/spec/connector-kit/v1/url-resolution.md`), `env.py` (`require_env`), `types.py`
  (the `McpTextContent` / `McpToolResult` wire shapes), `results.py` (`json_result` and
  its `*_if_ok` variants, plus `error_result`), and `search_filter.py`
  (`filter_by_query`, `make_query_filter`, `matches_result` and the field-extractor
  helpers). Shipment 2 added the rest: `transport.py` (`HttpRequest` / `HttpResponse`,
  the `Transport` Protocol, and `UrllibTransport`), `router.py` (`ToolRouter`), and
  `rest.py` (`make_rest_fetcher`, `make_rest_tool`) — **42 exported names** in all.
  `docs/modules/connector-kit.md` carries the Python-binding section: the exports with no
  Python counterpart, the asymmetries, and the kit's own divergence.

  **`UrllibTransport` enforces `url-resolution.md` §8 itself, and had to.** Measured on
  CPython 3.14.6: a header set through `Request(headers=...)` is carried across a
  cross-origin redirect, which is the bearer-token exfiltration `resolve_url_with_base`
  exists to prevent, reappearing one layer below where the corpus can see it. The
  tempting one-line alternative is wrong in the other direction —
  `add_unredirected_header` drops the credential on *every* redirect, same-origin
  included, turning an ordinary `/api/x` → `/api/x/` into a 401 — so the transport
  installs a redirect handler that strips only on an origin change. That is why §8 has
  **two** tests in each binding rather than one.
- `nimbus_sdk.data_profile`, `nimbus_sdk.distribution_channel`, `nimbus_sdk.icalendar`
  and `nimbus_sdk.jmap_fastmail` (`sdks/python/src/nimbus_sdk/<name>/`) — the four battery
  roots, each binding the TypeScript helper module of the same name and each executing the
  conformance corpus that pins it (`data-profile`, `distribution-channel`, `icalendar` and
  `jmap` respectively). They are what took this section from four import roots to eight,
  and Python from four executed corpora to eight. Their exports are listed in
  [`docs/api-surface-python.md`](./docs/api-surface-python.md) rather than here. The three
  that trim share the batteries preamble's §R7 set through the private
  `nimbus_sdk._whitespace` — a module file, not a package, because a directory under
  `nimbus_sdk/` is an import root and `test_api_surface.py` fails on one `IMPORT_ROOTS`
  does not list.
- `nimbus_sdk.signing` (`sdks/python/src/nimbus_sdk/signing/`) — the Python binding of
  `docs/spec/signing/v1/`, **all of it since RFC-0020's S3**. It has `canonical-json.md`
  (`canonicalize`, `canonicalize_manifest`, `CanonicalizationError`,
  `CANONICALIZATION_REASONS`), the pure half of `manifest-signature.md`
  (`base64url_encode` / `base64url_decode`, `jwk_thumbprint` with `Jwk`,
  `encode_protected_header` / `parse_protected_header` / `signing_input` with
  `ProtectedHeader`, and `SignatureError` / `SIGNATURE_REASONS`), and the crypto half —
  `sign_manifest` / `verify_manifest_signature` / `generate_signing_key` with
  `ManifestSignatureEnvelope`, all three **synchronous**, where TypeScript's are `async`.
  The Ed25519 under them is a **from-scratch RFC 8032** in the private
  `nimbus_sdk.signing._ed25519`: CPython ships no primitive and the dependency-free rule
  forbids `cryptography`, so this is the one binding of the three whose curve arithmetic
  is written here rather than supplied by the platform. That is why it is **the only
  signing surface in the repository carrying a security caveat**: signing and key
  generation both multiply by a secret scalar in CPython `int` arithmetic and are not
  constant-time, disclosed in `docs/SECURITY.md` and amended into RFC-0020 §8, which as
  accepted named signing alone. Verification touches only public data and carries no
  caveat in any binding. `_ed25519` stays private — neither other binding publishes raw
  Ed25519 either. Declared `experimental`, matching TypeScript's and Go's tier. It is the
  ninth import root, and it runs both signing corpora in full.

**The names under every root but `nimbus_sdk` are NOT re-exported from `nimbus_sdk`, and
must not be.** The split mirrors the `.` vs `./ipc` vs `./diagnostics` vs
`./connector-kit` boundary the TypeScript `exports` map publishes. The justification is
not uniformly "each is a separate contract" — `nimbus_sdk.connector_kit` is batteries,
with no spec or conformance corpus of its own beyond `url-resolution` — so the actual
claim, and the one that covers every root, is that **each is a separate surface**.
The TypeScript `exports` map has implied exactly this since `1.15.0`, by giving
`connector-kit` its own entry point alongside the contract-bearing `./ipc` and
`./diagnostics`. Python has no bundling reason to need a second entry point at all,
let alone a ninth, so the boundary is documentation — and hoisting the names to the top
level as a convenience would erase it. **The SET of roots is now gated by a test; the
no-re-export rule above still is not.**
[`docs/api-surface-python.md`](./docs/api-surface-python.md)
is a generated snapshot of all of them, and `sdks/python/tests/test_api_surface.py`
asserts the import roots found on disk are exactly the nine `IMPORT_ROOTS` lists — so a
tenth root fails CI until someone adds it there, and this section is what has to be
updated alongside it. Whether a name stays out of the wrong root is checked by review
alone, as it always was.

Everything Python claims, TypeScript claims too — but since `manifest-signature` a claimed
corpus may be only **partially** executed, so the claim sets coinciding no longer means the
executed *cases* do. A new case runs in both languages the moment it is indexed only when
both bindings publish the surface it exercises. **As of RFC-0020's S3 no binding defers
anything** — Python's Ed25519 emptied the repository's only `deferred` map — so today the
claim sets and the executed case sets do coincide; that is a fact about the current tree,
not a property of it, and
[`docs/conformance-coverage.md`](./docs/conformance-coverage.md) is the generated page
that says so. Check it — it renders
executed-of-published per corpus, and any deferred case files are named in the JSON beside
it — before assuming a new case is language-neutrality evidence. The
corpora TypeScript claims alone — `predicates`, `sandbox`, `manifest` and `item` — no
second binding runs, so those carry no language-neutrality evidence; `docs/spec/README.md`
says so. Which binding claims which corpus, and the case counts behind every one of these
numbers, is declared in
[`docs/conformance-coverage.json`](./docs/conformance-coverage.json) and rendered into
[`docs/conformance-coverage.md`](./docs/conformance-coverage.md) — that is the generated
home for what used to be restated by hand here. **Go claims exactly the corpora Python
does, and publishes the same capabilities.** Both are narrower than TypeScript by the same
set: neither binds `agents`, `audit-logger`, `crypto`, `flux-cd`, `hitl-request`,
`item-types`, `mcp-server`, `server`, `storybook`, `sync` or `types`. [`docs/stability-matrix.md`](./docs/stability-matrix.md)
shows the gaps capability by capability.

**Every module also carries a [stability tier](./docs/rfcs/0015-tiered-stability.md)** —
declared with a module-level `__stability__ = "frozen" | "stable" | "experimental"`
attribute, overridable per export with a `__stability_overrides__: dict[str, str]`
attribute mapping an export name to its own tier. The mechanism is real and supported,
but **no shipped module uses it today** — every published Python module takes its
module-level tier as-is (`connector_kit/urls.py`'s `resolve_url_with_base` is `frozen`
on the module's own merits, not an override; Python has no counterpart to Go's
`IsContractVersion` demotion, since Python's own equivalent, `_is_contract_version`, is
underscore-private and so needs no tier at all — see the Go surface section below). The
override-wins-over-default precedence path is exercised only by
`sdks/python/tests/test_stability.py` monkeypatching a real module in place, precisely
because no production module exercises it. Resolving it needs two passes — an AST walk
to find which module actually
*defines* each published name, then a runtime read of that module's `__stability__` /
`__stability_overrides__` — because a name's defining scope is not always the module
whose `__all__` the surface generator reads. There is no default: `api_surface.py`
raises, naming the module, if a published name's defining module declares neither.
`python scripts/api_surface.py` projects the resolved tier into
`docs/api-surface-python.md` as `` — **tier** — from `<defining module>` `` on each
export's line — the defining file follows the tier, not a trailing tag.

## Go surface (ten packages, and nothing at the module root)

Module `github.com/nimbus-agent/nimbus-sdk/sdks/go`, `go 1.26`, **zero `require` lines**.
The module root holds only `go.mod`: a package there would have an import path ending in
`/go` while carrying some other package name, forcing a named import at every call site.

[`docs/api-surface-go.md`](./docs/api-surface-go.md) is the authority on what the
exported surface currently holds — it is generated, and the Go equivalent of
`docs/api-surface.md`. The grouping below is listed anyway because it explains *why* the
surface is shaped this way, which the generated file, by design, does not:

- `connectorkit` (`sdks/go/connectorkit/`) — the batteries a hand-rolled MCP connector
  needs, binding Python's `nimbus_sdk.connector_kit`: the transport,
  tool router and REST factories, `ResolveURLWithBase`
  (the SSRF chokepoint, the one corpus-gated thing here), `RequireEnv`, `MCPTextContent` /
  `MCPToolResult`, `JSONResult` and the `*IfOk` builders, and the search filter. **One
  package where Python has nine modules**, with the file names matching Python's module
  names — Python's `__all__` already flattens that boundary for a caller, and splitting a
  Go package later is breaking where merging one is not. Python's **42** exported names
  become **76**, and the gap is mostly Go spelling one thing as several: a Python class
  with methods becomes a type plus its exported methods, which the surface walker counts
  separately. Three additions are real rather than accounting, and all three exist
  because Go lacks something Python has — `ErrConnectorKit` and `ErrTransport`, sentinels
  standing in for a base class Go cannot subclass; and `RedactedURL`, exported because Go
  has no constructor to redact a credential inside, so every site that builds a
  `TransportError` has to call it. Batteries, not contract — the divergence list lives in
  [`docs/modules/connector-kit.md`](./docs/modules/connector-kit.md), not here.
- `contract` (`sdks/go/contract/`) — `ContractVersions`, `HandshakeExit`,
  `IsContractVersion`, `Negotiate`, `NegotiationResult`, `NegotiationOk`,
  `NegotiationRefused`, `ManifestContractVersions`, `DeclaredVersionsMatch`, and
  `SDKVersion` — the module's own version, read from `debug.ReadBuildInfo()` rather than
  from a constant, which is why nothing in the release path maintains one. It reports
  `"(devel)"` from a checkout and from any consumer whose `replace` points at one.
- `spec` (`sdks/go/spec/`) — `LoadSchema` and `LoadCorpus` only. This is Python's single
  `nimbus_sdk` root split into two Go packages; a benign surface asymmetry.
- `diagnostics` (`sdks/go/diagnostics/`) — the diagnostics contract v0: `Encode`, `Parse`,
  `MeetsLevel`, `DiagnosticKinds`, `DiagnosticLevels`, the sealed `EncodeResult` /
  `ParseResult` with their four cases, and — unlike Python — an emitter: `NewEmitter`,
  `Emitter`, `Emit`, `EmitDetail`, `EmitError`, `EmitResult`, `EmitSinkFailed`. It is
  **synchronous**, where TypeScript's returns a `Promise`. `Encode` takes `any` rather
  than a typed struct, because §5 requires an unknown member to be reported with a JSON
  Pointer to it and no struct can carry one. Python's `format_timestamp` has no
  counterpart: `time.Format` is built in.
- `ipc` (`sdks/go/ipc/`) — the hello frame (`HelloMessage`, `EncodeHello`, `ParseHello`,
  `HelloResult`, `HelloOk`, `HelloRefused`), the NDJSON line reader (`LineReader` with
  `Push` / `Flush`, `IPCMaxLineBytes`, `ErrFrameTooLong`, `FlushResult`), and the
  handshake: `PerformHandshake`, `HandshakeConfig`, `HandshakeResult`,
  `HandshakeOk`, `HandshakeRefused` — synchronous, over `io.Reader` / `io.Writer`. See
  [`docs/api-surface-go.md`](./docs/api-surface-go.md) for the exact signatures, which
  this list does not repeat.
- `dataprofile`, `distributionchannel`, `icalendar` and `jmapfastmail`
  (`sdks/go/<name>/`) — the four battery packages, each binding the TypeScript helper
  module of the same name and each executing the conformance corpus that pins it
  (`data-profile`, `distribution-channel`, `icalendar` and `jmap` respectively, run from
  the test-only `conformance` package). They are four of the ten this heading counts, and
  they are what took Go from four executed corpora to eight. Their exported declarations
  are in [`docs/api-surface-go.md`](./docs/api-surface-go.md) rather than here — the same
  treatment the Python section gives its own four battery roots. The three that trim
  (`dataprofile`, `icalendar`, `jmapfastmail`) share one copy of the batteries preamble's
  §R7 set, `internal/whitespace`, as TypeScript's share `src/internal/whitespace.ts`.
- `signing` (`sdks/go/signing/`) — the Go binding of `docs/spec/signing/v1/`, whole since
  it landed, and since S3 one of **three** bindings that publish the whole of it:
  `Canonicalize` /
  `CanonicalizeManifest` / `CanonicalizationError` / `CanonicalizationReasons` for
  `canonical-json.md`, and `Base64URLEncode` / `Base64URLDecode`, `JWKThumbprint` with
  `JWK` / `PrivateJWK`, `EncodeProtectedHeader` / `ParseProtectedHeader` / `SigningInput`
  with `ProtectedHeader`, `SignManifest` / `VerifyManifestSignature` /
  `GenerateSigningKey` with `SignatureEnvelope`, and `SignatureError` / `SignatureReasons`
  for `manifest-signature.md` — the last three over `crypto/ed25519`, which the standard
  library supplies and the zero-dependency rule therefore permits. `Error` and `Reasons`
  were renamed to `CanonicalizationError` and `CanonicalizationReasons` when the envelope
  landed — a `feat!:` legal with no deprecation window only because the package is
  `experimental` — since `signing.Error` could not survive a second error type in the same
  package. Declared `experimental`, matching TypeScript's and Python's own tier for the
  module. It is the tenth package and runs both signing corpora in full, byte-identically
  with TypeScript — and now with Python, whose `sign` and `verify` cases were the last
  thing separating the three.
- `internal/gen`, `internal/apisurface`, `internal/whitespace` and a test-only `conformance`
  package are not part of the surface.

**Three asymmetries against the other bindings sit in that list, and a tag freezes every
one of them.** Recorded here rather than discovered at the first `go get`:

- **`contract.IsContractVersion` is public, and only in Go.** TypeScript's
  `isContractVersion` is module-private and Python's `_is_contract_version` is
  underscore-private; in both, the §3 predicate and the §5 hello parser share one module,
  so the predicate never crosses a boundary. Go's hello parser lives in a *different
  package* (RFC-0012 D2), and Go's only visibility control is the capital letter — so a
  packaging decision became a permanent public commitment. Duplicating the check inside
  `ipc` was the alternative, and two independently driftable copies of a corpus-pinned
  predicate is worse.
- **Python's `CONTRACT_VERSION_PATTERN` has no Go counterpart.** `contract` hand-rolls
  the check byte-wise rather than compiling a regexp at init, so there is no pattern
  object to publish; `IsContractVersion` is the only way to ask.
- **Go trims the `contract` qualifier where the package already supplies it**, so D4's
  "names follow Python's exactly" is true of every name's meaning and of every name's
  spelling but two: `CONTRACT_HANDSHAKE_EXIT` → `HandshakeExit` and
  `negotiate_contract_version` → `Negotiate`. It is trim-what-the-package-says, not
  drop-the-prefix — `CONTRACT_VERSIONS` stays `ContractVersions`, since `Versions` names
  nothing on its own.

**`sdks/go/spec/data/` is a committed copy of `docs/spec/`, file for file.** `go:embed`
refuses paths outside the module directory and `go build` never runs a generator, so Go
cannot reach `docs/spec/` the way Python's hatch build hook does. Regenerate with
`go -C sdks/go generate ./spec` after **any** change under `docs/spec/`, or
`spec/drift_test.go` fails the pull request — it compares the two trees in three
directions (content differs, file added upstream, file deleted upstream). This is the
mirror image of Python's local-only trap: Python's copy is gitignored and a stale one
passes silently, where Go's is committed and a stale one is a red CI job. The cost is
that every spec change now touches two trees.

The guard **skips** when `../../../docs/spec` is absent, because Go module zips ship
`_test.go` files and a consumer running `go test ./...` on the downloaded module has no
checkout to compare against. `NIMBUS_SPEC_DRIFT=required` turns that skip into a failure,
and the `go` CI job sets it — a bare skip would hide a path typo forever.

The embedded `fs.FS` is **unexported and stays that way**. Exporting it would make the
on-disk layout of `docs/spec` part of Go's public API, so moving `conformance/v1/framing/`
would become a Go breaking change while staying invisible to the other two bindings.
Python's `spec_root()` gets no counterpart at all: an embedded copy has no path.

Go executes `negotiation` (all three kinds — `negotiate`, `hello`, `declaration`), `framing`
(run against `LineReader`), `diagnostics` (`encode`, `parse`, `level`), `url-resolution`
(run against `connectorkit.ResolveURLWithBase`), `canonical-json` (run against
`signing.Canonicalize` / `signing.CanonicalizeManifest`), `manifest-signature` (all five
kinds — `base64url`, `thumbprint`, `ed25519`, `verify`, `sign`), and the four battery corpora
against the packages that bind them — `data-profile` against `dataprofile`,
`distribution-channel` against `distributionchannel`, `icalendar` against `icalendar`, and
`jmap` against `jmapfastmail` — nothing deferred in any. That is the same set of corpora
Python executes, and since RFC-0020's S3 gave `nimbus_sdk.signing` an Ed25519 it is the
same set of *cases* too: Python no longer defers `manifest-signature`'s three crypto
kinds. The two statements stay distinct even while they agree, because a claimed corpus
can be partially executed and the machinery that records it is still in place.
[`docs/conformance-coverage.md`](./docs/conformance-coverage.md) carries the per-corpus
executed-of-published counts.

**Fifteen corpora are published, and no binding but TypeScript runs them all.** Thirteen
carry their own `index.json`; two are fixture sets in the *top-level*
`docs/spec/conformance/v1/index.json`'s `fixtures` array (`manifest` and `item`), with
their case files sitting directly in the corpus directory and no `cases/` subdirectory.
The five Go does not claim are exactly those two plus `predicates`, `sandbox` and `mcp-server` —
`predicates`, `sandbox` and `mcp-server` bind surfaces neither Go nor Python publishes, and `manifest` /
`item` need a JSON Schema validator the dependency-free rule would make hand-written in
either. Every case count
behind these claims — the total across all fifteen corpora,
and how many of them each binding executes — lives in
[`docs/conformance-coverage.json`](./docs/conformance-coverage.json), rendered into
[`docs/conformance-coverage.md`](./docs/conformance-coverage.md), rather than restated
here.

Ten is nevertheless what GOVERNANCE criterion 1 asks of this binding, because
[RFC-0013](./docs/rfcs/0013-go-sdk-official.md) pins "the full conformance suite" to
**every published corpus whose surface the binding publishes** — the reading RFC-0008
already promoted Python under, on two corpora of the six then published. RFC-0013 also
records the four criteria as met and names the SDK owner, so **Go is official**;
officiality is a governance act, not a test result.

**`spec.LoadCorpus` decodes with `UseNumber`, and had to.** The `diagnostics` corpus
spells a non-finite `fields` value as the literal `1e400`, which overflows `float64`, and
`json.Unmarshal` returns an *error* for it where Python's `json.loads` yields `inf` and
`JSON.parse` yields `Infinity` — so before this branch the loader could not read that
corpus at all. Every corpus number is therefore a `json.Number`, and a `.(float64)`
assertion on corpus data is now always wrong. The exact literal is also what makes the
±(2⁵³−1) bound exact rather than post-rounding.

Go carries a **floor** per corpus rather than Python's exact case counts (`negotiation`'s
`TestTheCorpusIsSubstantial` fails under 30 total cases, `framing`'s inline check fails
under 20, `diagnostics`' under 60, `url-resolution`'s under 20), plus a structural
guard against silent vacuity in each runner — `runKind` fails when a *kind* filter
matches zero cases, `TestFramingCorpus` fails when its subtest count diverges from
`len(cases)`, different mechanisms catching the same class of mistake. Both languages
read the same `index.json`, so a duplicated exact pin would detect nothing and make
every new case a four-file edit.

Supported Go versions are **the two most recent stable minors** — Go's own policy — and
`go.mod`'s `go` directive names the **older** of the two. CI runs with
`GOTOOLCHAIN=local`, so a directive naming the newer minor would make the older leg fail
outright instead of quietly downloading a toolchain.

Releases are tagged **`sdks/go/vX.Y.Z`** (release-please component `sdks/go`,
`tag-separator: "/"`, set per-package so the other three components are untouched).
**Every `sdks/go` version from `v0.1.0` onward is pushed**, `release-go.yml` green on
each — so the pipeline is *observed*, not merely wired: `proxy.golang.org` serves the
module, `sum.golang.org` records its hashes, and `pkg.go.dev` renders the docs. Every one
of them is cached permanently; that is the shape of every future tag too, so a wrong one
cannot be taken back. For any future major ≥ 2, Go's semantic import versioning
requires the `/v2` suffix in the **module path itself**; `go.mod` declares the unsuffixed
path today, so a `sdks/go/v2.0.0` tag could not resolve. See
[`docs/rfcs/0012-go-sdk-binding.md`](./docs/rfcs/0012-go-sdk-binding.md).

**Every package also carries a [stability tier](./docs/rfcs/0015-tiered-stability.md)** —
declared with a `// Stability: frozen | stable | experimental` line inside the package
doc comment (the comment block immediately above `package name`), overridable per
declaration with the same `// Stability:` line inside that declaration's own doc comment
(used by `connectorkit.ResolveURLWithBase`, and by `contract.IsContractVersion`, whose
package-level `frozen` it overrides **down** to `experimental` — the one demotion in the
whole classification, recorded in RFC-0015 §3.3). Exactly one file per package may
declare the package-level tier — two is an error, not a first-match win, since silently
picking one of two disagreeing tiers is exactly the failure this design exists to
prevent — and a package with no `// Stability:` line anywhere fails the same way: the
walker errors out naming the package, there is no default.
`go -C sdks/go run ./internal/apisurface/cmd` projects the resolved tier into
`docs/api-surface-go.md` as `` — **tier** — from `<package>/<file>` `` on each
declaration's line — the defining file, package-qualified, follows the tier, not a
trailing tag.

**None of the five TypeScript CI checks below apply to Go**, but Go now has an
export-granularity gate of its own, shipped separately from them: the generated
`docs/api-surface-go.md`, gated by
`sdks/go/internal/apisurface/cmd/golden_test.go`, which fails the pull request when the
walker's live output no longer matches the committed snapshot. A second test in the same
file asserts the hand-maintained `packages` list in `cmd/main.go` covers every
non-internal package under `sdks/go`, so the gate cannot silently shrink when a package is
added. Python has its own too — see the five-checks bullet under
[Conventions / non-negotiables](#conventions--non-negotiables).

## How the bindings diverge

**The `ipc`, `diagnostics` and `signing` contract surfaces differ in three *behavioral*
ways.** Signing added **no fourth** — what it did was **widen the first**, which is the
more alarming outcome of the two. Two are long-standing — sync-vs-async, and
`isinstance`-vs-tagged-union narrowing. Diagnostics adds a third, verified by execution:
given
`extensionId: "\ud800"` (a lone UTF-16 surrogate), `encodeDiagnostic` returns
`{ ok: true, line: ... }` — `JSON.stringify` and `TextEncoder` both pass an ill-formed
code point through rather than rejecting it — while `encode_diagnostic` raises
`UnicodeEncodeError`, because `line.encode("utf-8")` cannot represent an unpaired
surrogate at all. This is permitted, not a bug: `docs/spec/diagnostics/v1/diagnostics.md`
§8 declares a lone surrogate in `extensionId` undefined behaviour in v0 — `extensionId`
is checked only for emptiness, no case in the conformance corpus pins a verdict for this
input, and neither binding may invent one until the manifest rule registry constrains
the identifier's format enough to rule the question out structurally. `event.py`'s own
docstring discloses the exact mechanism.

**The Go binding changes the shape of two of those three. It once added a fourth of its
own — the U+FFFD count for an invalidated multi-octet prefix — which
[RFC-0014](./docs/rfcs/0014-utf8-replacement-count.md) has since closed.**

- **Narrowing is now three-way**: TypeScript's tagged union, Python's `isinstance`, and
  Go's type switch over an interface sealed by an unexported marker method. Go's is the
  weakest of the three — the compiler checks **no exhaustiveness** on a type switch, where
  `mypy` *does* check it on `HelloOk | HelloRefused`, and a Go interface value can be
  `nil`, a state neither other binding can produce. That is an accepted cost of D4, not an
  oversight: it means **every caller needs a `default:` arm**, and every example in
  `sdks/go/README.md` has one for that reason.
- **Sync-vs-async is two-against-one on five of six functions, and it has gone from one
  function to six.**
  `ipc.PerformHandshake` is synchronous over `io.Reader` / `io.Writer`, matching Python's
  `perform_handshake`, so TypeScript's `async` is the minority position — which weakens
  the case that async is the contract's natural shape. Go adds one shape of its own on
  that function: `(HandshakeResult, error)`, where Python raises `FrameTooLongError` and
  TypeScript throws. **The result is non-nil if and only if the error is nil**, so a
  refusal — a defined §7 outcome — is never an error, and a transport failure is never a
  refusal. The streams are stdlib interfaces rather than the two-method object the other
  bindings inject, because Go has one worth binding to and they do not.

  **`performHandshake` used to be the whole of it. It is now one of six**, and TypeScript
  is still the outlier in every one: `performHandshake`; the emitter `createEmitter`
  returns, whose five level methods each yield a `Promise<EmitResult>` where
  `diagnostics.Emitter` is synchronous (recorded in the Go surface section above, never
  counted here until now); and `signing`'s four — `jwkThumbprint`, `generateSigningKey`,
  `signManifest`, `verifyManifestSignature`. **Five of the six now have all three
  bindings, and TypeScript is alone in all five.** RFC-0020's S3 is what changed that:
  Python's `generate_signing_key`, `sign_manifest` and `verify_manifest_signature` landed
  synchronous, alongside Go's, so the three that had only two bindings became genuine
  two-against-one rather than one-to-one. Only the emitter is still a pair, because Python
  ships none. This is the same entry it always was — not a fourth divergence — with a
  stronger claim inside it: on five of the six, async is the minority of three rather than
  one half of a pair, so TypeScript is outvoted rather than merely differing. The
  cause is not a taste difference — `crypto.subtle` has no synchronous form on the web
  platform, and binding to it is what keeps `./signing` runnable in a browser, Deno or an
  edge worker, which `node:crypto` would not. But a divergence that grows sixfold on one
  shipment is **structural**, not incidental, and the honest reading is that every future
  platform-crypto or I/O capability will land as a seventh, an eighth and a ninth. Nothing
  in CI counts them; this paragraph is the only census.
- **Go is a third answer to §8's undefined behaviour, and the nastiest of the three.**
  Given an ill-formed `extensionId`, `encoding/json` **substitutes U+FFFD for each
  ill-formed byte and returns no error** — measured on Go 1.27: a lone surrogate as WTF-8
  (`ED A0 80`) becomes **three** U+FFFD, `F0 9F` becomes two, and a bare `FF` becomes one.
  So `Encode` returns `ok` with the identifier **silently mutated**, where TypeScript
  passes the ill-formed code point through intact and Python raises `UnicodeEncodeError`.
  Decoding is not symmetric either: `json.Unmarshal` of the escape `"\ud800"` yields a
  *single* U+FFFD, so a round trip through Go changes both the bytes and their count.
  This is inherited, not chosen — §5's rejection tokens are closed, so there is no
  `invalid-utf8` to return, and §8 forbids a binding inventing a verdict until the
  manifest rule registry constrains the identifier's format. Same root cause as the
  bullet below: Go's standard library counts bytes where the web platform counts
  sequences.
- **The U+FFFD count for an invalidated multi-octet prefix was a Go-only divergence, and is
  now fixed.** Go emitted one U+FFFD per leftover octet where `TextDecoder` and
  `codecs.getincrementaldecoder` collapse an invalidated prefix into one. Because §6's limit
  is measured on decoded octets and §7 makes exceeding it terminal, that could kill a
  connection where another binding delivered the message — measured, on 200,000 repetitions
  of `F0 9F 41`. [RFC-0014](./docs/rfcs/0014-utf8-replacement-count.md) pinned
  `framing.md` §4 to Unicode's maximal-subpart rule, `sdks/go/ipc/utf8stream.go`'s
  `scanUTF8` implements it, and eight corpus cases hold all three bindings to it. Fixed
  rather than disclosed, like the U+0130 fold and unlike the three entries above it, because
  two of three bindings already agreed and the preamble already required them to.

- **U+0130 case folding is a divergence Go *corrects*, which is what makes it unlike the
  first three entries above.** `strings.ToLower` applies Unicode's **simple** case mapping
  where Python's `str.lower()` and JavaScript's `toLowerCase()` apply the **full** one; they
  disagree on exactly one assigned code point, `İ` → `U+0069` in Go against `U+0069 U+0307`
  in both others. Measured by sweeping all 0x110000 scalar values: that is the only real
  disagreement, the other 28 being Go's Unicode 17.0.0 against CPython's 16.0.0 on code
  points unassigned in 16. The connector kit's `foldForSearch` corrects it with a one-rune
  replacer and a test re-runs the sweep, so a future Go that adds a second special case
  fails CI rather than shipping. **Fixed rather than disclosed, like the U+FFFD count beside
  it** — that one because two of three bindings already agreed and the preamble already
  required them to, this one because the correction is a single code point.

**The strongest evidence this repository has for its own thesis came out of signing, and
it is evidence about the *reference* binding.** Three defects in TypeScript — the binding
five reviews had already passed — were found only because a second and a third binding
existed to disagree with it, and every one of them was a `SignatureError` contract
violation rather than a typo:

- `jwkThumbprint` let a `CanonicalizationError` escape §10's closed ten for a JWK whose
  `crv` or `x` carried a lone surrogate — reachable from `JSON.parse('"\ud800"')`, i.e.
  any registry handing back a malformed key set. §8 step 6's loop rethrows anything that
  is not a `SignatureError`, so it aborted verification outright. **Go answered
  `kid-unknown`**, and Go was right: step 6 skips a key it cannot thumbprint precisely so
  one bad entry in a rotation set cannot make every signature under that publisher
  unverifiable.
- `encodeProtectedHeader` let the same error escape, for a `kid` or `alg` carrying a lone
  surrogate — straight through the public signing path. **Go already wrapped it as
  `protected-malformed`**; TypeScript now does too. Python's binding independently hit the
  identical bug and fixed it the same way, plus one of its own — `json.loads` honours
  `NaN` / `Infinity` where `JSON.parse` and `encoding/json` refuse them, producing a
  *third* answer inside a closed token set on attacker-supplied input.
- `TextDecoder` **silently strips a leading BOM**: measured on bun 1.3.14, `new
  TextDecoder("utf-8", { fatal: true })` treats `EF BB BF` at offset 0 as a byte-order
  mark and removes it, so TypeScript **accepted** a protected header that Go's
  `json.Unmarshal` and Python's `bytes.decode("utf-8")` both reject as a syntax error.
  Accepting what the others reject is the worst direction a divergence can run, and it is
  the one direction a single-binding test suite can never see. The fix reads the raw bytes,
  because a post-decode check cannot see a BOM the decoder already removed.

None of the three could be pinned by a shared corpus case — neither a BOM nor a lone
surrogate survives a round trip through all three JSON decoders — so each is held by a
per-binding test instead. That is the same treatment RFC-0020 §5 already prescribes, and
it means the guard against regression is weaker here than a corpus case would be.

**What the crypto itself did was agree.** Go's `crypto/ed25519` and WebCrypto over
*both* BoringSSL (bun) and OpenSSL (node) produce byte-identical output on every `sign`
envelope and every `ed25519` vector in the corpus — the RFC 8032 vectors, a non-canonical
`S`, an all-zero key, the three small-order public keys, and the `y = p` / `y = p + 1`
encodings. Measured, not assumed, and re-measured in CI: `ci.yml` drives the
`manifest-signature` corpus twice on the TypeScript leg, once under Bun and once under
plain Node (`node scripts/ed25519-node.mjs`), because RFC 8032 leaves exactly these edge
cases to an implementation's own strictness and a Bun-only leg is structurally incapable
of noticing if the two libraries drift.

This inventory is scoped to `ipc`, `diagnostics` and `signing` — the contract surfaces
with a spec and a corpus — and is not exhaustive across the package. The connector kit is batteries,
not a contract, and carries its own divergences: non-finite numbers, where `json_result`
and Go's `JSONResult` both refuse and **`JSON.stringify` emitting `null` is the outlier**,
two bindings to one — now measured against shipped Go rather than predicted — and **object
key order**, where `encoding/json` sorts a map's keys and the other two emit insertion
order, which is not fixable in Go because a map has no insertion order to preserve. See
the Python- and Go-binding sections of
[`docs/modules/connector-kit.md`](./docs/modules/connector-kit.md) rather than this list.

Diagnostics separately adds two *surface* asymmetries, not further behavioral ones, and
they belong with the `connector-kit`-shaped gap Phase 3 of
[`docs/ROADMAP.md`](./docs/ROADMAP.md) already tracks: Python ships no emitter
(`createEmitter` / `DiagnosticEmitter` has no Python counterpart — nothing in this
dependency-free package writes to a sink), and Python alone ships `format_timestamp`,
since Python has no built-in equivalent of `Date#toISOString()`. Neither changes what
the same operation returns in both languages on a defined input; they are surface, not
behavior.

## The scaffolder (`tools/create-connector`)

The repository's third package, alongside `sdks/typescript` and `sdks/python` — and the
second Bun workspace member, since `sdks/python` is not one. It publishes to npm as
`@nimbus-dev/create-connector`, and the two documented invocations are:

```bash
npm create @nimbus-dev/connector@latest my-connector                     # TypeScript
npx @nimbus-dev/create-connector@latest my-connector --lang python       # Python
```

The Python line is `npx`, not `npm create`, on purpose: `npm create` is `npm init`, which
runs `npm exec` underneath and parses npm's own options first, so a `--lang` passed to
`npm create` without a `--` separator is silently swallowed and hands a Python author a
TypeScript project with no error. `npx` forwards everything after the first positional
argument unconditionally.

- **A template dotfile does not automatically ship.** npm strips `.gitignore` from every
  published tarball regardless of `files`, so `templates/*/_gitignore` is renamed by
  `TEMPLATE_FILE_RENAMES` in `tools/create-connector/src/generate.ts`. It is not the only such
  name. `src/pack-and-generate.test.ts` packs the package and asserts the tarball generates the
  same tree the checkout does — that guard, not a list, is what protects a new template file.
- `templates/typescript/` (10 files) and `templates/python/` (9 files) are **deliberately
  outside `tsconfig.json`'s `include`**, which is `["src/**/*"]`. They are not this
  package's sources — they depend on `@modelcontextprotocol/sdk`, `zod` and `mcp`, which
  this dependency-free repository does not install, so `bun run typecheck` here cannot and
  must not compile them. The `scaffold-typescript` / `scaffold-python` CI jobs are where
  they are typechecked, built, tested and driven as a process, against a generated project
  with its own real dependencies.
- `src/docs-excerpts.test.ts` pins `sdks/typescript/README.md` and
  `docs/quickstart-*.md` to the template files and the CLI's `USAGE` string they quote,
  via `<!-- excerpt-of: -->` / `<!-- quoted-from: -->` markers. It replaces the drift test
  the deleted `examples/quickstart-connector/` carried. It runs under
  `bun run scaffold:test`, **not** under `sdks/typescript`'s suite — editing that README
  and running only `bun run test` will not catch drift.
- No fenced `ts` block in `sdks/typescript/README.md` may import
  `@modelcontextprotocol/sdk` or `zod`; `docs-snippets` refuses third-party specifiers by
  name, and there is deliberately no skip marker. The template's `main.ts` is therefore
  quoted there as a ```` ```text ```` illustration, which is what
  `scripts/docs-snippets.ts` prescribes for a snippet that must not compile.

## Commands

All TypeScript commands run from `sdks/typescript/` (or via the root proxy scripts,
e.g. `bun run test` at the repository root).

```bash
bun install         # from the repo root — Bun workspaces
cd sdks/typescript
bun run typecheck   # tsc --noEmit (strict)
bun run lint        # biome check src/ scripts/ examples/
bun run test        # bun test
bun run build       # tsc → dist/ (JS + .d.ts + declaration maps)
bun run api:surface # regenerate docs/api-surface.md after any exports change
bun run conformance:coverage # regenerate docs/conformance-coverage.md from docs/conformance-coverage.json
```

`bun run stability:matrix` (from the repository root, after `bun run build` — it reads
`dist/`) regenerates `docs/stability-matrix.md`, the same way `bun run api:surface` and
`bun run conformance:coverage` regenerate their own goldens.

The scaffolder has its own three, from the repository root:

```bash
bun run scaffold:typecheck   # tsc --noEmit over src/ only — never over templates/
bun run scaffold:lint        # biome check src/ templates/
bun run scaffold:test        # bun test src/ — includes the README/quickstart drift guard
```

Python commands run from `sdks/python/`:

```bash
cd sdks/python
python -m pip install build hatchling ruff mypy pytest
python -m pip install --require-hashes -r verify-requirements.txt  # mypy and pytest import it
python -m pip install -e .      # editable install
python -m ruff check . && python -m ruff format --check .
python -m mypy                  # strict
python -m pytest -q
python -m build                 # sdist + wheel into dist/
python scripts/api_surface.py   # regenerate docs/api-surface-python.md after any surface change
```

Go commands run from the repository root, via `go -C`:

```bash
go -C sdks/go build ./...
go -C sdks/go vet ./...
test -z "$(gofmt -l sdks/go)"                      # `gofmt -l` alone exits 0 — it can never fail a build
NIMBUS_SPEC_DRIFT=required go -C sdks/go test ./...  # without the env var an absent docs/spec SKIPS
go -C sdks/go generate ./spec                      # re-sync sdks/go/spec/data from docs/spec
go -C sdks/go run ./internal/apisurface/cmd        # regenerate docs/api-surface-go.md after any exports change
```

## Conventions / non-negotiables

- **Dependency-free at runtime.** No `dependencies` in `package.json`. If you need
  a helper, inline it — never add a runtime dep to the published surface.
- **No `any`; TypeScript strict.** Use `unknown` for external/cross-boundary data
  and narrow with a type guard. Biome enforces `noExplicitAny` + `noConsole` in
  `sdks/typescript/src/` (tests may log) — see `biome.json`.
- **MIT license.** Do not change the license field.
- Tests live alongside source as `*.test.ts` in `sdks/typescript/src/`.
- **A new conformance corpus needs a `docs/conformance-coverage.json` entry for every
  binding** — a claim or a recorded reason it does not claim the corpus —
  `sdks/typescript/scripts/corpus-parity.test.ts` fails otherwise. Regenerate
  `docs/conformance-coverage.md` with `bun run conformance:coverage` after editing it.
- **`docs/stability-matrix.md` is generated and gated.** Regenerate it with
  `bun run build && bun run stability:matrix` from the repository root after any surface
  or `docs/modules/*.md` change; `stability-matrix.test.ts` fails the pull request when
  the committed page no longer matches a fresh render. Every cell is read from the three
  API-surface goldens on every render — never stored in the page — so there is no cell to
  go stale, only a `covers:` claim that can miss a module. **A row whose tiers differ
  across bindings needs a `<!-- tier-note: … -->` on its `docs/modules/` page saying why,
  and a row whose tiers agree must not carry one** — the render throws in both cases. A
  `—` gap needs no note. The reasoning is in `docs/ARCHITECTURE.md`'s design record.
- **One source file maps to exactly one capability page.** The matrix's claim unit is the
  defining module, resolved the same way `docs-coverage.test.ts` already resolves a
  `covers:` comment — so a file claimed by two pages, or two files that both need the same
  page's story, is a modeling error, not a matrix bug. Either remedy is legitimate:
  split the file so each half has its own page, or merge the pages so one page claims
  both files — a file that resists splitting usually means the two capabilities are
  really one.
- **Five checks guard the TypeScript surface, across two workflows, and they fire on
  different things.** Do not think of them as one checklist — a change can trip any
  subset. Four live in `ci.yml`:
  - **A new or changed *export*** trips one: regenerate `docs/api-surface.md` with
    `bun run api:surface` (`sdks/typescript/scripts/api-surface.test.ts`). This is the
    only gate with export granularity. Note `api-surface.md` also lists `private`
    members, so an internal-only change to a published class still fails it until you
    re-run `api:surface`. Since [RFC-0015](./docs/rfcs/0015-tiered-stability.md), this
    golden also records every export's resolved stability tier — see the Public surface
    section above for the declaration mechanism.
  - **A new *module* reachable from the published surface** trips two, and both key on
    the module rather than the export — adding an export to a module that already has
    one trips neither. It needs a `docs/modules/*.md` page claiming it in a
    `<!-- covers: -->` comment (`scripts/docs-coverage.test.ts`, which resolves the
    surface's modules and requires each to be claimed by exactly one page), **and** an
    entry in one of the tables under `sdks/typescript/scripts/smoke-calls/`, which
    `scripts/smoke-calls.mjs` joins, enforced by
    `scripts/smoke-calls.test.ts`, which executes every entry against the built `dist/`.
  - **A fenced `ts` block** trips a fourth: `scripts/docs-snippets.test.ts` typechecks
    every one against `dist/`. Its reach is narrower than "anything under `docs/`" —
    `SNIPPET_SOURCES` is `docs/modules/*.md`, `docs/README.md`, and the package's own
    `README.md`. Snippets in `docs/rfcs/`, `docs/spec/`, or `docs/superpowers/` are not
    compiled, so a plan or design doc can go stale without CI noticing.

  **A sixth check also lives in `ci.yml`, and is not one of the five above**:
  `sdks/typescript/scripts/stability-matrix.test.ts` fails the pull request when a fresh
  render of `docs/stability-matrix.md` no longer matches the committed page (see the
  `docs/stability-matrix.md` Conventions bullet above). A tier change in *any* of the
  three bindings trips it, not just TypeScript's — every cell it renders is read live
  from `docs/api-surface.md`, `docs/api-surface-python.md` and `docs/api-surface-go.md`
  — so its reach is scoped like the fifth check below rather than the four TypeScript-only
  checks above it. Unlike the fifth, it runs inside `ci.yml`'s ordinary `bun run test`
  step rather than the separate `commit-subject.yml` workflow.

  The fifth does **not** live in `ci.yml`:
  - **A surface change whose PR title under-declares the Conventional Commit type the
    tiered-stability rule table requires, or a `frozen` module's surface changed with no
    RFC cited in the PR body**, trips it. It is a second, independent rule inside
    `sdks/typescript/scripts/conventional-commit-guard.ts` — the same file that already
    enforces the carried-commits rule (see [Stacking a multi-part
    change](./docs/CONTRIBUTING.md#stacking-a-multi-part-change)) — implemented in the
    pure `stability-rules.ts` next to it. It diffs `docs/api-surface.md`,
    `docs/api-surface-python.md` and `docs/api-surface-go.md`, base → head, against
    [RFC-0015](./docs/rfcs/0015-tiered-stability.md)'s rule table, so unlike the other
    four this one reads all three bindings' goldens, not TypeScript's alone.

    It runs from **`.github/workflows/commit-subject.yml`** (workflow name `Commit
    Subject`), a separate lightweight workflow rather than a `ci.yml` job: the guard
    reads the pull request's *title*, and this repo merges by squash only, so a title
    edited after a green run must re-trigger the check — meaning the workflow needs
    `pull_request: types: [edited]`, an event `ci.yml`'s full cross-OS/scaffold/conformance
    matrix cannot afford to re-run on every retitle.

    **Naming trap:** the job id is `commit-guard` and the job has no `name:` key, so
    **GitHub reports the status check as `commit-guard`, not `commit-subject`.**
    Configure branch protection to require `commit-guard` — searching for
    `commit-subject` there finds nothing.

  The four `ci.yml` checks read TypeScript only; Go now has an export-granularity gate
  of its own — see the Go surface section above — but it is a golden-file comparison
  against `docs/api-surface-go.md` plus a package-coverage assertion, not one of these
  five. **All three bindings now gate their surface, and no two do it the same way.** Go
  compares `docs/api-surface-go.md` against a walker's live output and asserts its
  `packages` list covers every non-internal package. Python compares
  `docs/api-surface-python.md` against a generator that imports each published root, and
  additionally asserts that the import roots on disk are the nine documented — a tenth
  root would leave the golden file matching while a whole surface went unrecorded. Neither
  is one of the five above, which read TypeScript only — except the fifth's surface-diff
  half, which reads all three.
- **A pull request runs only the CI jobs its paths reach.** `ci.yml`'s `changes` job
  evaluates [`.github/path-filters.yml`](./.github/path-filters.yml), and each heavy job runs
  only when its filter matches. A push to `main` always runs everything, because a branch
  does not have to be up to date to merge, so the merged tree can differ from the tested one.
  A filter that is too narrow fails *open*: the job is skipped and `ci-complete` stays green.
  The filters are therefore deliberately generous, and `path-filters.test.ts` holds the
  couplings that are easy to forget. For example, `docs/spec/` reaches every binding and the
  scaffolder, and `CLAUDE.md` reaches `build-test` because `corpus-parity.test.ts` gates prose
  in it. `ci-complete` accepts a skipped job only if the `changes` job itself succeeded. The
  checks `main` requires (the `General` ruleset) are `ci-complete`,
  `Analyze (javascript-typescript)`, `cla` and `commit-guard`, and merges are squash-only.
- **A `@moduleStability` tag in a comment attached directly to an `import` is silently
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
- **Python reads the spec from `src/nimbus_sdk/_data/spec`, not from `docs/spec`.**
  `spec_root()` prefers that bundled copy; it is gitignored and regenerated by the
  hatch build hook. So after editing anything under `docs/spec/`, run
  `python -m pip install -e .` from `sdks/python/` **before** `pytest` — otherwise the
  suite reads the previous snapshot and passes while executing none of your changes.
  CI never hits this (it installs into a clean checkout); it is a local-only trap.
- **A worktree under `.claude/worktrees/` silently borrows the parent checkout's
  `node_modules`.** Node and TypeScript resolution walk *up* out of the worktree and into
  `<repo>/node_modules`, so a package can resolve a dependency it never declares and every
  local run goes green while CI — which checks out flat — fails. This is not hypothetical:
  `tools/create-connector` named `"node"` in its `tsconfig` `types` without any package
  declaring `@types/node`, six reviewers ran it clean, and it took down `build-test` on all
  three OSes plus both scaffold jobs the moment it reached CI (fixed in #95's follow-up).
  **To reproduce CI honestly, clone the branch somewhere outside the repository** —
  `git clone --branch <branch> . <tmpdir>` then `bun install --frozen-lockfile` — and run the
  gates there. Build before testing, the same order `.github/workflows/ci.yml` uses: `bun run
  build` from the repository root, then `bun run --cwd tools/create-connector build`. Skipping
  this step fails `api-surface`, `smoke-calls`, and `pack-and-generate` on a missing `dist/`
  for the wrong reason — those three gates execute the built package, not the source tree —
  which teaches the reader to distrust the recipe rather than trust it. Only then run the
  gates. This is the same failure the `scaffold-*` jobs generate into `$RUNNER_TEMP` to
  avoid, one level up: resolution reaching past a boundary and satisfying a dependency the
  real environment does not have.
- **Two roots.** `sdks/typescript/scripts/paths.ts` distinguishes `packageRoot`
  (`package.json`, `src/`, `dist/`) from `repoRoot` (`docs/`, and the language-neutral
  `docs/spec/`). Scripts import from it rather than computing a root themselves.
- The spec in `docs/spec/` and the docs surface in `docs/` are **language-neutral** and stay
  at the repository root. They are not TypeScript's to move.
- **The Python distribution is `nimbus-dev-sdk`; the import is `nimbus_sdk`.** PyPI's
  namespace is flat and `nimbus-sdk` belongs to an unrelated project — `pip install
  nimbus-sdk` installs the wrong package rather than failing.
- **Zero runtime dependencies in Python too.** `[project].dependencies` stays empty;
  `hatchling` is a build backend, not a dependency.
- **Zero dependencies in Go, tests included.** `sdks/go/go.mod` has no `require` block and
  the suite is stdlib `testing` only — no testify, no `x/tools`. That buys a CI property
  neither other language has: a module with no dependencies needs no *module* downloads,
  so the `go` job needs no `proxy.golang.org` or `sum.golang.org` allowance. It is not the
  same as needing no network — `actions/setup-go` still fetches a toolchain, because the
  runners preinstall one Go version and the matrix asks for two.
- **Dependency updates are manual: a maintainer bumps everything in periodic bulk PRs.**
  Dependabot's version updates and fix PRs are retired; its alerts stay on. Follow
  [Updating dependencies](./docs/CONTRIBUTING.md#updating-dependencies), which keeps the
  reasoning its configuration carried — `bun outdated -r` (a bare `bun outdated` at the root
  reports nothing), `bun.lock` committed with the manifests, CodeQL's `init` and `analyze`
  on one SHA, and `sdks/python/verify-requirements.txt` regenerated from its `.in` with
  `--upgrade`, never hand-edited. **`bun outdated -r` does not see the scaffolder's
  templates** (`tools/create-connector/templates/*`): they are not workspace members, so
  their ranges are checked against the registries by hand and proven by generating and
  running a project, as the `scaffold-*` CI jobs do.

- **Delete design specs and plans once their work ships.** `docs/superpowers/` holds only
  design work that has not shipped yet. When it ships, move what is still useful to its
  permanent home, then delete the files; git history keeps them. Decisions and rejected
  alternatives go to the design record in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md#design-record),
  anything deferred goes to the roadmap's
  [recorded follow-ups](./docs/ROADMAP.md#recorded-follow-ups), and contributor rules go to
  this file or `docs/CONTRIBUTING.md`. A source comment should not cite "the design" or "the
  plan": after the prune there is nothing to follow, so state the reason inline or point at
  one of those documents.

## Relationship to other repos

- [`Nimbus`](https://github.com/nimbus-agent/Nimbus) — gateway/CLI monorepo, the
  first-party consumer; its connectors depend on `@nimbus-dev/sdk`. For local
  co-development, the monorepo's `bun run platform:link` `bun link`s a sibling
  `../nimbus-sdk` checkout.

## Releasing

**Four release-please components release independently**, one per package, and
`separate-pull-requests` is on — so merged Conventional Commits open a release PR *per
component*, and merging one tags and publishes only that component:

**All four share one `.release-please-manifest.json`, so merging one release PR shows the
others as conflicted until release-please rebases them** (`always-update: true` does this
within about a minute). The conflict is self-healing; the cost is that each rebase
restarts the full cross-OS CI matrix, so draining N release PRs by hand is N sequential
matrix runs. Run the **`Release Drain`** workflow instead — a manual `workflow_dispatch`
that arms `gh pr merge --auto` on every open release PR so each lands as its own checks
pass. It is deliberately manual: arming on PR creation would make every merged `feat:`
publish itself, and neither an npm publish past 72h nor a Go tag cached by
`proxy.golang.org` can be taken back. **Do not switch to `separate-pull-requests: false`**
— a grouped PR cannot parse a version out of its own title and silently publishes
nothing; `sdks/typescript/scripts/release-config-guard.test.ts` pins the key and explains
why.

| Component | Package | Registry | Changelog |
|---|---|---|---|
| `sdks/typescript` | `@nimbus-dev/sdk` | npm | `sdks/typescript/CHANGELOG.md` |
| `sdks/python` | `nimbus-dev-sdk` | PyPI | `sdks/python/CHANGELOG.md` |
| `tools/create-connector` | `@nimbus-dev/create-connector` | npm | `tools/create-connector/CHANGELOG.md` |
| `sdks/go` | `github.com/nimbus-agent/nimbus-sdk/sdks/go` | none — a `sdks/go/vX.Y.Z` tag the module proxy serves | `sdks/go/CHANGELOG.md` |

Record a user-facing change in the changelog of the package you touched — not
TypeScript's by default.

**release-please assigns a commit to a component by the PATHS it touches, not by its
scope.** A squashed pull request titled `fix(go):` that also edits one file under
`sdks/python/` cuts a *Python* patch release whose changelog entry reads `**go:** …` —
observed on [#155](https://github.com/nimbus-agent/nimbus-sdk/pull/155), which corrected a
docstring in `sdks/python/src/nimbus_sdk/ipc/ndjson.py` and released `nimbus-dev-sdk`
0.8.1 for it. Keep a change that spans packages in separate pull requests, or accept that
every package it touches releases under that one subject line.

**One such span cannot currently be avoided.** `sdks/typescript/scripts/stability-rules.test.ts`
pins the export count of all three API-surface goldens, so a Python or Go surface change
must also edit that TypeScript file. Under a releasing type it therefore cuts a TypeScript
release too, with a changelog entry naming the other binding: `@nimbus-dev/sdk` 1.28.0 and
1.29.0 list `nimbus_sdk.jmap_fastmail` (#239) and Go's `jmapfastmail` (#244). Decoupling
the pins is a [recorded follow-up](./docs/ROADMAP.md#recorded-follow-ups).

**No release path uses a long-lived token.** Both npm jobs publish with `--provenance`;
the PyPI job publishes via Trusted Publishers with
[PEP 740](https://peps.python.org/pep-0740/) attestations. All three authenticate over
GitHub OIDC, and no publish job goes green until a post-publish check has re-installed the
artifact *from the registry* and verified its provenance — in-job steps for the two npm
packages, a separate `verify-python-publish` job for PyPI. See
[`docs/RELEASING.md`](./docs/RELEASING.md).
