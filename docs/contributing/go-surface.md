# Go surface (ten packages, and nothing at the module root)

One of the [background pages](../CONTRIBUTING.md#background-pages): why this part has the shape it has.
The rules every change must follow are in [CLAUDE.md](../../CLAUDE.md).

Module `github.com/nimbus-agent/nimbus-sdk/sdks/go`, `go 1.26`, **zero `require` lines**.
The module root holds only `go.mod`: a package there would have an import path ending in
`/go` while carrying some other package name, forcing a named import at every call site.

[`docs/api-surface-go.md`](../api-surface-go.md) is the authority on what the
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
  [`docs/modules/connector-kit.md`](../modules/connector-kit.md), not here.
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
  [`docs/api-surface-go.md`](../api-surface-go.md) for the exact signatures, which
  this list does not repeat.
- `dataprofile`, `distributionchannel`, `icalendar` and `jmapfastmail`
  (`sdks/go/<name>/`) — the four battery packages, each binding the TypeScript helper
  module of the same name and each executing the conformance corpus that pins it
  (`data-profile`, `distribution-channel`, `icalendar` and `jmap` respectively, run from
  the test-only `conformance` package). They are four of the ten this heading counts, and
  they are what took Go from four executed corpora to eight. Their exported declarations
  are in [`docs/api-surface-go.md`](../api-surface-go.md) rather than here — the same
  treatment the [Python page](./python-surface.md) gives its own four battery roots. The three that trim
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
mirror image of Python's local-only trap: Python's copy is gitignored, so a stale one is
caught only by a local test (`test_spec_snapshot.py`), where Go's is committed and a stale
one is a red CI job. The cost is that every spec change now touches two trees.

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
[`docs/conformance-coverage.md`](../conformance-coverage.md) carries the per-corpus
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
[`docs/conformance-coverage.json`](../conformance-coverage.json), rendered into
[`docs/conformance-coverage.md`](../conformance-coverage.md), rather than restated
here.

Ten is nevertheless what GOVERNANCE criterion 1 asks of this binding, because
[RFC-0013](../rfcs/0013-go-sdk-official.md) pins "the full conformance suite" to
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
[`docs/rfcs/0012-go-sdk-binding.md`](../rfcs/0012-go-sdk-binding.md).

**Every package also carries a [stability tier](../rfcs/0015-tiered-stability.md)** —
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

**None of the [five TypeScript CI checks](./ci-checks.md#the-checks-on-the-public-surface)
apply to Go**, but Go now has an export-granularity gate of its own, shipped separately from them: the generated
`docs/api-surface-go.md`, gated by
`sdks/go/internal/apisurface/cmd/golden_test.go`, which fails the pull request when the
walker's live output no longer matches the committed snapshot. A second test in the same
file asserts the hand-maintained `packages` list in `cmd/main.go` covers every
non-internal package under `sdks/go`, so the gate cannot silently shrink when a package is
added. Python has its own too — see
[the same page](./ci-checks.md#the-checks-on-the-public-surface).

## Zero dependencies, and what that buys CI

**Zero dependencies in Go, tests included.** `sdks/go/go.mod` has no `require` block and
the suite is stdlib `testing` only — no testify, no `x/tools`. That buys a CI property
neither other language has: a module with no dependencies needs no *module* downloads,
so the `go` job needs no `proxy.golang.org` or `sum.golang.org` allowance. It is not the
same as needing no network — `actions/setup-go` still fetches a toolchain, because the
runners preinstall one Go version and the matrix asks for two.
