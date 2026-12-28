# How the bindings diverge

One of the [background pages](../CONTRIBUTING.md#background-pages): why this part has the shape it has.
The rules every change must follow are in [CLAUDE.md](../../CLAUDE.md).

**The `ipc`, `diagnostics` and `signing` contract surfaces differ in three *behavioral*
ways.** Signing added **no fourth** — what it did was **widen the first**, which is the
more alarming outcome of the two. Two are long-standing — sync-vs-async, and
`isinstance`-vs-tagged-union narrowing. Diagnostics adds a third, verified by execution:
given
`extensionId: "\ud800"` (a lone UTF-16 surrogate), `encodeDiagnostic` returns
`{ ok: true, line: ... }` — `JSON.stringify` writes the ill-formed code point as the
escape `\ud800` rather than rejecting it — while `encode_diagnostic` raises
`UnicodeEncodeError`, because `line.encode("utf-8")` cannot represent an unpaired
surrogate at all. This is permitted, not a bug: `docs/spec/diagnostics/v1/diagnostics.md`
§8 declares a lone surrogate in `extensionId` undefined behaviour in v0 — `extensionId`
is checked only for emptiness, no case in the conformance corpus pins a verdict for this
input, and neither binding may invent one until the manifest rule registry constrains
the identifier's format enough to rule the question out structurally. `event.py`'s own
docstring discloses the exact mechanism.

**The Go binding changes the shape of two of those three. It once added a fourth of its
own — the U+FFFD count for an invalidated multi-octet prefix — which
[RFC-0014](../rfcs/0014-utf8-replacement-count.md) has since closed.**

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
  `diagnostics.Emitter` is synchronous (recorded on the [Go surface](./go-surface.md) page,
  never counted here until now); and `signing`'s four — `jwkThumbprint`, `generateSigningKey`,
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
  keeps the ill-formed code point as an escape and Python raises `UnicodeEncodeError`.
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
  of `F0 9F 41`. [RFC-0014](../rfcs/0014-utf8-replacement-count.md) pinned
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
[`docs/modules/connector-kit.md`](../modules/connector-kit.md) rather than this list.

Diagnostics separately adds two *surface* asymmetries, not further behavioral ones, and
they belong with the `connector-kit`-shaped gap Phase 3 of
[`docs/ROADMAP.md`](../ROADMAP.md) already tracks: Python ships no emitter
(`createEmitter` / `DiagnosticEmitter` has no Python counterpart — nothing in this
dependency-free package writes to a sink), and Python alone ships `format_timestamp`,
since Python has no built-in equivalent of `Date#toISOString()`. Neither changes what
the same operation returns in both languages on a defined input; they are surface, not
behavior.
