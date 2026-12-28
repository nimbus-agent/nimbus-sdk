# Python surface (nine import roots, deliberately)

One of the [background pages](../CONTRIBUTING.md#background-pages): why this part has the shape it has.
The rules every change must follow are in [CLAUDE.md](../../CLAUDE.md).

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
  too, which makes this a majority rather than a split. See
  [the inventory](./binding-divergence.md).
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
  [`docs/api-surface-python.md`](../api-surface-python.md) rather than here. The three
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
level as a convenience would erase it. **The SET of roots is gated by a test; the
no-re-export rule above is tested for `diagnostics` only (`test_diagnostics.py`).**
[`docs/api-surface-python.md`](../api-surface-python.md)
is a generated snapshot of all of them, and `sdks/python/tests/test_api_surface.py`
asserts the import roots found on disk are exactly the nine `IMPORT_ROOTS` lists — so a
tenth root fails CI until someone adds it there, and this page is what has to be
updated alongside it. For the other roots a name hoisted into `nimbus_sdk` shows up only as
a new line in that snapshot, so review must refuse it.

Everything Python claims, TypeScript claims too — but since `manifest-signature` a claimed
corpus may be only **partially** executed, so the claim sets coinciding no longer means the
executed *cases* do. A new case runs in both languages the moment it is indexed only when
both bindings publish the surface it exercises. **As of RFC-0020's S3 no binding defers
anything** — Python's Ed25519 emptied the repository's only `deferred` map — so today the
claim sets and the executed case sets do coincide; that is a fact about the current tree,
not a property of it, and
[`docs/conformance-coverage.md`](../conformance-coverage.md) is the generated page
that says so. Check it — it renders
executed-of-published per corpus, and any deferred case files are named in the JSON beside
it — before assuming a new case is language-neutrality evidence. The
corpora TypeScript claims alone — `predicates`, `sandbox`, `manifest` and `item` — no
second binding runs, so those carry no language-neutrality evidence; `docs/spec/README.md`
says so. Which binding claims which corpus, and the case counts behind every one of these
numbers, is declared in
[`docs/conformance-coverage.json`](../conformance-coverage.json) and rendered into
[`docs/conformance-coverage.md`](../conformance-coverage.md) — that is the generated
home for what used to be restated by hand here. **Go claims exactly the corpora Python
does, and publishes the same capabilities.** Both are narrower than TypeScript by the same
set: neither binds `agents`, `audit-logger`, `crypto`, `flux-cd`, `hitl-request`,
`item-types`, `mcp-server`, `server`, `storybook`, `sync` or `types`. [`docs/stability-matrix.md`](../stability-matrix.md)
shows the gaps capability by capability.

**Every module also carries a [stability tier](../rfcs/0015-tiered-stability.md)** —
declared with a module-level `__stability__ = "frozen" | "stable" | "experimental"`
attribute, overridable per export with a `__stability_overrides__: dict[str, str]`
attribute mapping an export name to its own tier. The mechanism is real and supported,
but **no shipped module uses it today** — every published Python module takes its
module-level tier as-is (`connector_kit/urls.py`'s `resolve_url_with_base` is `frozen`
on the module's own merits, not an override; Python has no counterpart to Go's
`IsContractVersion` demotion, since Python's own equivalent, `_is_contract_version`, is
underscore-private and so needs no tier at all — see the [Go surface](./go-surface.md)). The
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
