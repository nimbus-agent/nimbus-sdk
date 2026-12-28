# Nimbus SDK

The MIT-licensed, dependency-free authoring contract for
[Nimbus](https://github.com/nimbus-agent/Nimbus) connectors and extensions.

The contract is defined once, language-neutrally, in [`spec/`](./spec/). Each SDK
below is a *binding* of that contract and is held to the same conformance suite.

| SDK | Package | Requires | Status |
|---|---|---|---|
| [TypeScript](../sdks/typescript/) | [`@nimbus-dev/sdk`](https://www.npmjs.com/package/@nimbus-dev/sdk) | Node **≥ 22**, ESM | Reference implementation |
| [Python](../sdks/python/) | [`nimbus-dev-sdk`](https://pypi.org/project/nimbus-dev-sdk/) | Python **≥ 3.11** | Official |
| [Go](../sdks/go/) | `github.com/nimbus-agent/nimbus-sdk/sdks/go` | Go **≥ 1.26** | Official |

Each publishes with the strongest provenance its ecosystem supports: npm with
`--provenance`, PyPI with [PEP 740](https://peps.python.org/pep-0740/) attestations, both
via GitHub OIDC with no long-lived token. Go's answer is different in kind rather than
weaker — it has no registry and no publish credential at all: a tag *is* the release, and
what protects a consumer there is `sum.golang.org`, the checksum transparency log every
`go` client verifies automatically. See [Releasing](./RELEASING.md).

The Go binding is the newest. It publishes the same capabilities Python does, so the two
are narrower than TypeScript by the same set of modules (the rows of the
[stability matrix](./stability-matrix.md) showing `—` for both). Go executes exactly
the corpora Python claims — every case of every one of them, nothing deferred — which is
every published corpus its surface publishes. Python matches it case for case again as of
[RFC-0020](./rfcs/0020-manifest-signing.md)'s S3, which gave `nimbus_sdk.signing` a
from-scratch Ed25519 and retired the one gap between them, `manifest-signature`'s three
crypto kinds. Which corpus each binding claims,
and the case counts behind it, is generated into
[`docs/conformance-coverage.md`](./conformance-coverage.md) rather than restated here.
[RFC-0012](./rfcs/0012-go-sdk-binding.md) records its layout, tag format and release model;
[RFC-0013](./rfcs/0013-go-sdk-official.md) promotes it to **official**, names its owner,
and pins what "the full conformance suite" means in
[GOVERNANCE.md](./GOVERNANCE.md#how-a-language-becomes-official)'s criterion 1.

## Scaffold a connector

A third package,
[`@nimbus-dev/create-connector`](https://www.npmjs.com/package/@nimbus-dev/create-connector),
generates a connector that handshakes and then serves MCP, in either language:

```bash
npm create @nimbus-dev/connector@latest my-connector                  # TypeScript
npx @nimbus-dev/create-connector@latest my-connector --lang python    # Python
```

The Python line is `npx`, not `npm create`, on purpose: `npm create` parses npm's own
options first, so a `--lang` passed without a `--` separator is silently swallowed and you
get a TypeScript project with no error. Walk through either output — and understand what
you got — with the [TypeScript](./quickstart-typescript.md) or
[Python](./quickstart-python.md) quickstart. CI generates, installs, builds, tests and
drives that output as a process on every run.

The org ships a **second** scaffolder,
[`create-nimbus-connector`](https://github.com/nimbus-agent/create-nimbus-connector), and the
two do different jobs: this one templates a greenfield project you then write by hand, and is
the only one that emits Python; that one turns a small JSON spec into a connector in the shape
the first-party Nimbus connectors already share, and is the one to reach for when wrapping a
REST API. Both ship, each for its own job: converging them into one was considered and
[settled as this division of labour](https://github.com/nimbus-agent/create-nimbus-connector/blob/main/docs/CONSOLIDATION.md)
on 2026-12-11 — neither is deprecated.

### Supported versions

The declared floors — `engines.node`, `requires-python`, and `go.mod`'s `go`
directive — are
[`stability-matrix.md`'s Runtime support section](./stability-matrix.md#runtime-support),
generated from the packages themselves; that section owns the floors and they are not
restated here. What CI actually *tests* is a separate claim the generator cannot make —
it is not read from any package — so it is recorded here instead, across **Linux, macOS
and Windows**:

- **Node 22, 24 and 26** — an ESM smoke test that imports the published entry points.
  macOS runs Node 26 only.
- **Python 3.11, 3.12, 3.13, 3.14 and 3.15** on Linux. macOS and Windows run the floor and
  the newest, 3.11 and 3.15.
- **Go 1.26 and 1.27** — the two most recent stable minors, which is Go's own support
  policy. macOS runs 1.27 only. The `go` directive names the *older* of the two on purpose;
  see [`sdks/go/README.md`](../sdks/go/README.md#supported-go-versions).

This is not duplication: the matrix section is generated and pins the declared floor
value each package ships; this list is hand-maintained and pins the versions CI's
matrix jobs actually run, per OS — which, for TypeScript and Go, does not include the
floor on every OS (macOS runs each of those two on its newest supported version only).
A pull request runs only the jobs its changed paths reach; a push to `main` runs them all.

The TypeScript package is **ESM-only** (`"type": "module"`); there is no CommonJS build.
It ships its own `.d.ts` and declares no minimum TypeScript language version — if you need
one guaranteed, open an issue rather than inferring it from the current build.

Dropping a runtime version is a breaking change and follows the
[deprecation policy](./DEPRECATION-POLICY.md), which records why the Node 20 → 22 move
shipped as a minor rather than a major.

## Modules

Start with [`server.md`](./modules/server.md) and [`types.md`](./modules/types.md) — the
contract itself — then reach for a battery as you need it. Every public export of every
`exports` entry point is documented on one of these pages. A guard
(`sdks/typescript/scripts/docs-coverage.test.ts`) fails CI if that stops being true.

| Module | What it is |
|--------|------------|
| [`server`](./modules/server.md) | `NimbusExtensionServer` — the connector entry point |
| [`types`](./modules/types.md) | `ExtensionManifest`, `NimbusItem` — the core contract shapes |
| [`contract-version`](./modules/contract-version.md) | Contract-version negotiation — the majors, the algorithm |
| [`item-types`](./modules/item-types.md) | The item-type vocabulary and its guards |
| [`agents`](./modules/agents.md) | Agent briefs, their guards, and the guard factory |
| [`audit-logger`](./modules/audit-logger.md) | The scoped audit logger |
| [`hitl-request`](./modules/hitl-request.md) | Human-in-the-loop request shapes |
| [`crypto`](./modules/crypto.md) | JWTs and service-account tokens, plus the original Ed25519 manifest signing, deprecated in favour of `signing` |
| [`icalendar`](./modules/icalendar.md) | RFC 5545 building and parsing |
| [`jmap-fastmail`](./modules/jmap-fastmail.md) | Headers, attachment metadata, capped preview |
| [`data-profile`](./modules/data-profile.md) | CSV / JSON / Parquet structural profiling |
| [`flux-cd`](./modules/flux-cd.md) | Flux CD kind registry |
| [`storybook`](./modules/storybook.md) | Storybook helpers |
| [`distribution-channel`](./modules/distribution-channel.md) | Channel resolution |
| [`ipc`](./modules/ipc.md) | NDJSON line reading and IPC framing |
| [`testing`](./modules/testing.md) | `MockGateway`, contract tests, the sandbox probe |
| [`connector-kit`](./modules/connector-kit.md) | Dependency-free MCP connector helpers: Zod tool registration, Bearer-auth REST fetch |
| [`diagnostics`](./modules/diagnostics.md) | The structured, redaction-safe diagnostic and audit envelope |
| [`signing`](./modules/signing.md) | Deterministic manifest canonicalization, and the pure half of the detached JWS envelope |
| [`sync`](./modules/sync.md) | The sync contract: how an extension hands indexable items to the gateway |
| [`mcp-server`](./modules/mcp-server.md) | An MCP server layer for stdio that serves two protocol eras (TypeScript only) |
| [`manifest-signature`](./modules/manifest-signature.md) | Signing, verifying and key generation for the detached JWS envelope |

## Examples

- [`tools/create-connector/templates/`](../tools/create-connector/templates/) — the
  smallest connector that handshakes and serves, in both languages. Generate it with the
  [quickstarts](#scaffold-a-connector) rather than copying it by hand.
- [`sdks/typescript/examples/calendar-connector/`](../sdks/typescript/examples/calendar-connector/) —
  HITL gating, the audit logger, and the `icalendar` battery building the VEVENT an
  approver is shown.

## Policies and process

- [Roadmap](./ROADMAP.md) · [Architecture](./ARCHITECTURE.md) · [Glossary](./GLOSSARY.md)
- [Inclusion policy](./INCLUSION-POLICY.md) — the bar a new battery must clear
- [Deprecation policy](./DEPRECATION-POLICY.md) — how an export is retired
- [Governance](./GOVERNANCE.md) · [Releasing](./RELEASING.md) · [Security](./SECURITY.md)
- [How each surface is built, how the bindings diverge, and what CI checks](./CONTRIBUTING.md#background-pages) —
  six background pages for contributors
- [Contributing](./CONTRIBUTING.md) — and
  [Discussions](https://github.com/nimbus-agent/Nimbus/discussions), where questions are
  asked, on the Nimbus board
- [Stability and support matrix](./stability-matrix.md) — every capability crossed with
  every binding's stability tier, plus binding status and runtime support floors, in one
  place
- [API surface](./api-surface.md) — the generated snapshot of every public export
- [Python API surface](./api-surface-python.md) — the same, for every name in all nine
  `nimbus_sdk` import roots
- [Go API surface](./api-surface-go.md) — the same, for every exported declaration in all
  ten Go packages
- [Contract spec](./spec/) — versioned JSON Schemas, the
  [manifest rule registry](./spec/rules/v1/), the NDJSON
  [wire spec](./spec/wire/v1/framing.md), and the conformance corpora every language
  binding validates against
- [RFCs](./rfcs/) — contract changes, with the compatibility impact and rationale that
  produced them

## License

MIT — see [LICENSE](../LICENSE).
