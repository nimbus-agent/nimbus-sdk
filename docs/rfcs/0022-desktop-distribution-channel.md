# RFC-0022 — A `desktop` distribution channel, read from a `nimbus-channel` marker

- **Status:** accepted
- **Opened:** 2026-12-06
- **Landed:** 2026-12-06, this document with the `distribution-channel` change it records
  (spec §6, corpus, and the TypeScript, Python and Go bindings)
- **Affects:** [`docs/spec/batteries/v1/distribution-channel.md`](../spec/batteries/v1/distribution-channel.md)
  (§1–§6), the `distribution-channel` corpus under
  `docs/spec/conformance/v1/distribution-channel/`, `sdks/typescript/src/distribution-channel.ts`,
  `nimbus_sdk.distribution_channel`, and the Go package `distributionchannel`
- **Roadmap:** no box of its own; it is the SDK half of the Nimbus desktop app's
  distribution work
- **Pillars:** 2 (polyglot SDKs), 3 (batteries for connectors & apps), 7 (versioning &
  compatibility)
- **Builds on:** [RFC-0017](./0017-battery-specifications.md), which gave this battery its
  normative document and corpus; [RFC-0015](./0015-tiered-stability.md), whose rule table
  makes this change cost a major; and [RFC-0019](./0019-additive-signature-changes.md),
  which is why the optional parameters alone would not have

## Summary

`DistributionChannel` gains an eighth member, **`desktop`**, and
`resolveDistributionChannel` gains a second source of the answer: a one-line text file named
**`nimbus-channel`** shipped beside the binary (§6 of the battery spec). The precedence is
**environment marker, then marker file, then path heuristics**. `channelUpgradeHint("desktop")`
returns `Installed with the Nimbus desktop app — updates come through the app.`

Because the module is `frozen` and widening a closed union is a signature change, this is a
`feat!:` and a major for TypeScript, and it needs this RFC.

## Problem

The Nimbus desktop app bundles the gateway and the CLI as sidecars. The CLI's
`nimbus update` replaces the binary in place unless the SDK says a package manager owns the
install (`resolveDistributionChannel`), and a bundled binary has no package manager: it is
owned by the app's own updater. Left alone, `nimbus update` run from a desktop install would
overwrite a sidecar the app believes it controls, and the two would then disagree about which
version is installed.

The binary therefore has to learn that it is a desktop install, and it has to learn it in a
way that works for every launcher. The environment variable
(`NIMBUS_DISTRIBUTION_CHANNEL`) is not enough: a bundle cannot set it for processes started
by a shell, a service manager or a user double-clicking a file. A file shipped beside the
binary travels with it however it is launched. The path heuristics cannot help either, for the
reason RFC-0017 §3.2 already records: a bundle's install location carries no distinguishing
segment.

## The change

1. **An eighth channel**, `desktop`, in the closed set of §1, with its upgrade hint as
   contract text (§4).
2. **A marker file** (§6): `nimbus-channel`, whose content (one leading U+FEFF removed,
   trimmed with the §R7 set) must equal a channel name exactly; anything else is ignored.
   §6.1 fixes where it is looked for, in order — `<NIMBUS_SIDECAR_DIR>/nimbus-channel` when
   that variable is non-empty and absolute (Linux packages place resources in
   `/usr/lib/<product>/`, not beside the sidecars in `/usr/bin`, so the desktop's launchers set
   it); beside the symlink-resolved executable; and, on `darwin` only, in
   `<…>.app/Contents/Resources/` for an executable in `<…>.app/Contents/MacOS`.
3. **Two more injected inputs** (§1): the marker reader and the platform. A binding MUST NOT
   reach the real filesystem or platform when they are supplied.
4. **Lexical path rules** (§6.1): root, absoluteness, dirname and join are specified, not
   delegated to a runtime's path library, so that TypeScript, Python and Go answer
   identically for the same path.
5. **Precedence** (§5): environment marker, then marker file, then path heuristics. An
   unrecognised, unreadable or non-UTF-8 marker falls through rather than failing.

The corpus gains the cases that pin each of these, and all three bindings execute them.

## Compatibility

This is a breaking change under the repository's own rules, and it is declared as one rather
than argued down.

- **TypeScript.** `DistributionChannel` is a closed union and the module is `frozen`. Widening
  the union is a signature change (RFC-0015 §2: `Signature changed` / `frozen` is `feat!:` plus
  an RFC), and it is genuinely breaking for a consumer: a `switch (channel)` that is
  exhaustive over the seven current members, or a `Record<DistributionChannel, T>`, stops
  compiling. `channelUpgradeHint` is documented as exhaustive for the same reason. The
  optional `readFile` and `platform` options on `ResolveChannelOptions` are additive on their
  own (RFC-0019) and would not have required this; the union is what does.
- **Python.** `DistributionChannel` is a `Literal`, so the same exhaustiveness argument holds
  under `mypy --strict`. `resolve_distribution_channel` gains two optional keyword
  parameters, and the package publishes one new constant, `MARKER_FILENAME`.
- **Go.** `Channel` gains `Desktop`; `Config` gains `ReadFile` and `Platform`; the package
  publishes `MarkerFilename`. A `switch` over the `Channel` constants is the Go analogue of
  the exhaustive consumer.
- **Behaviour.** A binary with no `nimbus-channel` file resolves exactly as before: the
  default reader returns an absence for a missing file, and every pre-existing corpus case
  passes unchanged. The only observable difference for an existing install is the one extra
  file read.
- **Deprecation window.** None is owed. [`DEPRECATION-POLICY.md`](../DEPRECATION-POLICY.md)
  binds the *removal* of a `stable` or `frozen` export; this change removes no export, no
  parameter and no member, so there is nothing to mark `@deprecated` and nothing to wait on.
  The RFC does not waive the window; the window does not apply. (The commit guard prints
  "removed from a frozen python/go module" notices for the previous `Literal`, function and
  `Config` lines: the Python and Go goldens render a changed signature as one removed line
  plus one added line, and each of those names still exists in the new golden. A reviewer
  confirming the window by hand finds no export gone.)

## Versions

- **`@nimbus-dev/sdk` (TypeScript):** `2.3.0` → **`3.0.0`**.
- **`nimbus-dev-sdk` (Python) and `sdks/go`:** whatever release-please computes for a `!`
  commit under the repository's configuration. `release-please-config.json` does not set
  `bump-minor-pre-major` for either package, so under release-please's defaults a breaking
  commit on a `0.x` package proposes **`1.0.0`**, not the next `0.y`. That is a decision the
  maintainers make when the release PRs open, not one this RFC makes for them: for Go in
  particular, `1.0.0` is a commitment to semver stability and the tag is unretractable once
  the module proxy has served it ([`RELEASING.md`](../RELEASING.md) §Why `sdks/go` pins
  `initial-version`). If the maintainers prefer `0.y`, the lever is
  `bump-minor-pre-major` on those two packages, in a change of its own.

## Alternatives rejected

**A separate, experimental marker module.** It would keep this change a minor, and it would
split channel logic across two modules: a consumer would call `resolveDistributionChannel`
and then separately ask the marker module, and the precedence between the environment
variable and the marker — which the spec has to define in one place for three bindings to
agree — would live in every consumer instead. It would also leave the `DistributionChannel`
union incomplete: a desktop install would resolve to `null` from the one function every
consumer already calls, which is the "undetected, not unmanaged" trap the module's own
documentation warns about.

**A marker read only by the gateway.** The CLI is the component that runs `nimbus update`;
making only the gateway marker-aware would make the CLI duplicate the lookup (and its path
rules, in a language-specific way), and the SDK's channel list would stop being the complete
answer to "how was this installed?".

**Platform-specific heuristics instead of a file.** A `desktop` heuristic over install paths
is the §3.2 anti-pattern: a path rule one binding gets slightly differently from another, for
a location that varies by installer and user. A file whose content names the channel has no
such ambiguity.

**Delegating the marker's path handling to each runtime.** Tried first, and rejected in review:
Node's `join` normalises `..` and doubled separators, `ntpath.isabs` changed its answer for
rooted paths between Python versions, and `dirname` disagrees on trailing separators. All
three bindings answering identically for the same path required stating the rules (§6.1).
