# nimbus-sdk — Releasing

How each SDK is published. All three are official and all three ship today — Go was
promoted by [RFC-0013](./rfcs/0013-go-sdk-official.md). Its pipeline has **run for real**
across every version from `sdks/go/v0.1.0` onward, so everything below about
`proxy.golang.org` and `sum.golang.org` is observed and not merely designed.

Every binding is held to the **same guarantees**, even where the mechanics differ — and
Go is where "the mechanics differ" does real work, because the guarantee that actually
protects a Go consumer is not the one the other two rely on. That is spelled out in the
Go section rather than smoothed over here.

## Release parity — the guarantees every SDK meets

Whatever the language, an official Nimbus SDK is released so that:

1. **It is automated from Conventional Commits.** [release-please](https://github.com/googleapis/release-please)
   turns merged commits into a release PR and a maintained `CHANGELOG`; merging the
   PR cuts the release. No hand-run publish commands.
2. **There are no long-lived publish tokens.** Authentication to the registry is
   short-lived and identity-based (GitHub OIDC / Trusted Publishers), or there is no
   registry credential at all (Go). No `NPM_TOKEN` / `PYPI_TOKEN` in repo secrets.
3. **It carries verifiable provenance.** The published artifact is signed and
   attestable back to *this repo, this workflow, this commit*. **Go satisfies this
   differently in kind**, and the difference is not cosmetic — see
   [below](#go--module-proxy-implemented-and-exercised).
4. **It runs on hardened CI.** `step-security/harden-runner`, pinned action SHAs,
   `persist-credentials: false`, least-privilege `permissions`.
5. **It is verified after publish.** The job re-fetches the released artifact from
   the registry and verifies it before going green — because most registries cannot
   unpublish, so a post-publish failure must *report* damage, not cause it. npm and
   PyPI both verify **cryptographically**: npm through `npm audit signatures`, PyPI
   through [`pypi-attestations`](https://github.com/trailofbits/pypi-attestations),
   which checks the PEP 740 attestation's Sigstore signature against a policy naming
   this issuer, this repository, this workflow ref, and this commit. In both cases the
   expected values are derived from the running job's **own** GitHub context, never
   from the registry's metadata — verifying a registry's claims against those same
   claims would prove nothing.

### At a glance

| SDK | Registry | Automation | Publish auth | Provenance | Post-publish verify |
|---|---|---|---|---|---|
| **TypeScript** *(shipping)* | npm | release-please `node` | OIDC Trusted Publisher — no token | `npm publish --provenance` (Sigstore) | install from npm + `npm audit signatures` + provenance attestation check |
| **Python** *(shipping)* | PyPI | release-please `python` | OIDC Trusted Publishers — no token | PEP 740 attestations (Sigstore) | download from PyPI + `pypi-attestations` **Sigstore verification** against a self-derived policy |
| **Go** *(shipping)* | none — module proxy | release-please `sdks/go` → `sdks/go/vX.Y.Z` tag | tag push — no registry credential | `sum.golang.org` (load-bearing) + SLSA provenance on a `git archive` of the module tree (supplementary) | resolve `@version` through `proxy.golang.org` from a scratch directory and require a `go.sum` entry |

## TypeScript → npm (implemented today)

Defined in [`.github/workflows/release.yml`](../.github/workflows/release.yml).

1. **Release PR.** On push to `main`, release-please (config in
   [`release-please-config.json`](../release-please-config.json), state in
   [`.release-please-manifest.json`](../.release-please-manifest.json)) opens/updates
   the release PR. The org blocks `GITHUB_TOKEN` from creating PRs, so the PR is
   opened with a **short-lived token minted from the "Nimbus Release Bot" GitHub App**
   (~1h), not a stored PAT.

   Releases are tagged `typescript-vX.Y.Z`. Tags of the form `sdk-vX.Y.Z` are historical,
   frozen at `sdk-v1.10.0` — the last release cut before the SDK moved to `sdks/typescript/`
   and its release-please component was renamed from `sdk` to `typescript`.
2. **Publish** (only when `ts_released == 'true'`, the `typescript` component's own
   release flag — the npm job is gated per-component, not on the release-please run
   as a whole), with `id-token: write`:
   - Hardened runner (egress `audit`, so the Sigstore signing chain isn't blocked),
     build + typecheck + test.
   - `npm` is upgraded to `>= 11.5.1` (the floor for OIDC trusted publishing).
   - **Preflight** asserts the OIDC token is present and npm meets the floor —
     because npm cannot unpublish after 72h, this fails *before* a provenance-less
     publish can happen.
   - `npm publish --provenance --access public` — **no `NODE_AUTH_TOKEN`**; the npm
     trusted-publisher binding authenticates via GitHub OIDC and attaches provenance.
   - **Verify the published tarball**: install `@nimbus-dev/sdk@<version>` into a
     clean tree and run `npm audit signatures`, retried to ride out packument +
     attestation propagation lag.
   - **Verify provenance** names this repo, workflow, and commit
     (`verify-npm-provenance`, severity `gate`).

This is the reference pipeline the other languages mirror.

### The scaffolder → npm

`@nimbus-dev/create-connector` (`tools/create-connector`) is a fourth release-please
component, tagged `create-connector-vX.Y.Z`, and publishes the same way:
`publish-create-connector` builds, typechecks, lints and tests the package, runs the shared
preflight (with `expected-version` from release-please's `cc_version`), publishes with
`--provenance`, and verifies the registry signature and the provenance attestation.
`smoke-create-connector` then runs the two invocations the quickstarts document,
`npm create @nimbus-dev/connector@<version>` and
`npx @nimbus-dev/create-connector@<version> … --lang python`, against the registry, and
checks that each produced a project in the right language, with its `.gitignore`. No
pre-publish job can run them, since both resolve the package from npm. It is a separate job
for the same reason `verify-python-publish` is: it only downloads and reads, so it can be
re-run safely while the registry catches up.

## Python → PyPI (implemented today)

Defined in [`.github/workflows/release.yml`](../.github/workflows/release.yml).

1. **Release PR.** The `python` component in
   [`release-please-config.json`](../release-please-config.json)
   (`release-type: "python"`, package `nimbus-dev-sdk`) gives the Python SDK its own
   release PR and `CHANGELOG`, independent of the `typescript` component.

   Releases are tagged `python-vX.Y.Z`.
2. **Publish** (`publish-python`, only when `py_released == 'true'`), running in the
   `pypi` GitHub Environment with `id-token: write`:
   - Hardened runner, then install + lint (`ruff`) + typecheck (`mypy`, strict) +
     test (`pytest`) — `release.yml` and `ci.yml` fire independently off the same
     push, so this job re-runs the checks rather than trusting CI already ran
     against this exact tree, mirroring the npm publish job.
   - **Preflight** asserts the OIDC token is present and that `pyproject.toml`'s
     declared version matches the version release-please released — because PyPI
     can never re-upload a version, even after deletion, so this must fail *before*
     anything is built.
   - `python -m build` produces the sdist + wheel. A **gate step** then refuses to
     publish unless `dist/` holds exactly one wheel and one sdist at the released
     version, the wheel is pure Python (`py3-none-any` — this package has no
     compiled extensions), and both artifacts ship the `_data/` contract fixtures
     above a floor count.
   - [`pypa/gh-action-pypi-publish`](https://github.com/pypa/gh-action-pypi-publish)
     publishes with **`attestations: true`** and **no password** — the PyPI Trusted
     Publisher binding (this repo, `release.yml`, the `pypi` environment)
     authenticates via GitHub OIDC and attaches **PEP 740 attestations** (Sigstore),
     the direct analogue of npm's `--provenance`.
3. **Verify** (`verify-python-publish`, needs `publish-python`): split into its own
   job so a post-publish failure has a green re-run path — re-running
   `publish-python` itself would retry the upload and die on PyPI's 400 "File
   already exists," while this job only downloads and reads, so it is safe to
   re-run as many times as propagation lag requires.
   - **Download** the published wheel from `pypi.org/simple` by exact version,
     retried to ride out CDN propagation lag.
   - **Verify the PEP 740 attestation cryptographically**
     ([`sdks/python/scripts/verify_publish.py`](../sdks/python/scripts/verify_publish.py)),
     using a `pypi-attestations` toolchain pinned by hash in
     [`verify-requirements.txt`](../sdks/python/verify-requirements.txt). The Sigstore
     signature is checked against a policy composed from this run's own context — the
     GitHub OIDC issuer, `https://github.com/$GITHUB_REPOSITORY`, the Build Config URI
     `https://github.com/$GITHUB_WORKFLOW_REF`, and `$GITHUB_SHA` — plus the attested
     subject name and digest against the downloaded bytes.

     Two details are load-bearing and easy to lose in a refactor. PyPI's own `publisher`
     object is **not** an input: deriving the expectation from the document being checked
     would prove nothing. And the GitHub **environment** is read from the signing
     certificate rather than through the publisher policy, because
     `pypi-attestations`' `GitHubPublisher` does not enforce it — a wrong environment
     verifies successfully. `release-workflow-guard.test.ts` keeps the expected value in
     step with `publish-python`'s `environment:` at PR time.

This is the infrastructure half of
[roadmap Phase 2](./ROADMAP.md#phase-2--prove-polyglot-with-python) — a Python
release ships tokenless, attested, and verified end-to-end. The phase's other exit
criterion, a Python-authored connector passing the conformance suite, is separate
and still open.

## Go → module proxy (implemented and exercised)

Defined in [`.github/workflows/release-go.yml`](../.github/workflows/release-go.yml).
Every decision below is recorded in [RFC-0012](./rfcs/0012-go-sdk-binding.md).

Go does **not** push to a package registry. A module is "published" by **tagging a
commit**; `proxy.golang.org` fetches it from the VCS on first request and `pkg.go.dev`
renders its docs. There is no publish credential to protect, and no artifact anyone
downloads by hand.

1. **Release PR.** The `sdks/go` component in
   [`release-please-config.json`](../release-please-config.json)
   (`release-type: "go"`, `tag-separator: "/"`, `include-component-in-tag: true`) opens
   its own release PR and maintains `sdks/go/CHANGELOG.md`.

   Releases are tagged **`sdks/go/vX.Y.Z`** — the form the module proxy requires of a
   module in a subdirectory, and the reason this component alone needs a `/` separator.
   The option was confirmed **per-package** before it was set, against the exact
   release-please version the pinned action runs, so the `typescript-`, `python-`, and
   `create-connector-` tags are provably unaffected. The evidence is in
   [RFC-0012](./rfcs/0012-go-sdk-binding.md#the-tag-format-and-the-evidence-behind-it).

2. **The tag is the release.** `release-go.yml` fires on `sdks/go/v*` and **publishes
   nothing** — there is nothing to publish. Its `attest` job builds the module and
   attaches `actions/attest-build-provenance` to a `git archive` of `sdks/go` at that
   tag: a real, reproducible artifact anyone can regenerate and diff. It is deliberately
   *not* the zip `go get` fetches — that zip is synthesized by `proxy.golang.org`, and
   reproducing it byte-for-byte needs `golang.org/x/mod/zip`, a dependency this
   dependency-free module cannot take. So the attestation attests **what was tagged**,
   not what was served.

3. **Verify, from outside any checkout.** The `verify` job runs `go mod init` in a fresh
   temporary directory and `go get`s the published version through the public proxy,
   retrying because propagation is asynchronous, then **requires a `go.sum` entry** for
   it. A build inside the repository would prove only that the source tree compiles; this
   proves the module resolves for a stranger.

**The load-bearing guarantee for a Go consumer is `sum.golang.org`, not the
attestation.** This is a correction to what
[the roadmap](./ROADMAP.md#phase-3--scale-languages--batteries) originally promised —
that Go would get "the same 'verifiable, tokenless' property as the npm/PyPI SDKs" — and
it does not survive contact with how Go distribution works. **Nobody fetches GitHub
Release artifacts for a Go module.** `go get` resolves through `proxy.golang.org`, so an
attestation on a tarball no consumer downloads is ceremony, however correctly it is
produced.

What does protect a Go consumer is the **checksum database**: a public, append-only
transparency log of module hashes that **every `go` client verifies automatically**, with
no opt-in and no extra command. That is *broader in reach* than npm provenance, which
most installs never check, and *narrower in claim*, since it attests that the bytes are
unchanged rather than where they were built. **Different in kind, not weaker** — and the
`go.sum` assertion in the verify job is there precisely because it is the guarantee that
actually reaches users.

**No tag signing.** Conventional `git tag -s` needs a private key in repository secrets,
which would put a long-lived credential into the one language in this repository that
needs no publish credential at all — inverting the property Go should demonstrate most
cleanly. If tag signing is wanted later it must be keyless (Sigstore `gitsign`, OIDC, no
stored key).

**Two irreversible properties to respect on every push.** `proxy.golang.org`
caches a version permanently within minutes of the first fetch — deleting the tag does
not unpublish it, and re-tagging the same version with different content is visible
forever as a checksum mismatch. There is no dry run: a throwaway `v0.0.1` is cached
forever too. **Merging an `sdks/go` release PR is therefore itself the publish**, with no
further confirmation step — every version from `v0.1.0` onward went out that way, minutes
after its release PR merged. And for any major version **≥ 2**, Go's semantic import
versioning requires the `/v2` suffix in the **module path itself**; `sdks/go/go.mod`
declares the unsuffixed path, so a `sdks/go/v2.0.0` tag cannot resolve until the module
path moves.

### Go takes no bootstrap tag

`git tag --list` shows `create-connector-v0.0.0`, pushed deliberately when that component
was added, and `.release-please-manifest.json` was seeded with `"sdks/go": "0.0.0"` by the same
pattern. **Do not complete the pattern.** A `sdks/go/v0.0.0` tag is not a local
bookkeeping marker the way an npm one is: the moment anything resolves it,
`proxy.golang.org` caches `github.com/nimbus-agent/nimbus-sdk/sdks/go@v0.0.0` and
`sum.golang.org` records its hash, permanently, and `pkg.go.dev` may index a version that
was never meant to exist. The npm precedent transfers no risk because npm publishes on a
`npm publish`, not on a tag — a `create-connector-v0.0.0` tag put nothing in a registry.
For Go the tag *is* the publish, which is the whole point of the section above.

The tag is not needed, either. The manifest entry alone does the bootstrapping:
release-please treats a manifest version of exactly `"0.0.0"` as the sentinel for "never
released" and skips *synthesizing* a latest release for that path. It still looks the tag
up — `backfillReleasesFromTags` derives `sdks/go/v0.0.0` from the manifest seed and
searches for it — and simply finds nothing. That miss is the mechanism, and the two halves
of this section are causally linked rather than independent: **not pushing the tag is
precisely what leaves the component with no latest release**, and therefore at the base
initial version rather than bumped from a prior one. `create-connector` released `0.1.0`
instead of `1.0.0` for exactly the opposite reason — its `v0.0.0` tag *was* pushed, so
release-please had something to bump from.

With no latest release found, the commit range for the first release PR is *all* of the
default branch's history, filtered to commits touching `sdks/go/` — which for a component
added in one branch is exactly that branch's commits, so nothing needs narrowing.

**Neither knob release-please offers can narrow it per-component anyway**, which is worth
knowing before someone reaches for one. `bootstrap-sha` ("For the initial release of a
library, only consider as far back as this commit SHA") and `last-release-sha` ("For any
release, only consider as far back as this commit SHA") are both **top-level** options in
`release-please-config.json`, not per-package ones: setting either to scope Go's first
release would move the floor for `sdks/typescript`, `sdks/python`, and
`tools/create-connector` at the same time. The schema marks both "an uncommon use case
and should generally be avoided." Leave them unset.

### Why `sdks/go` pins `initial-version`

`release-please-config.json` sets `"initial-version": "0.1.0"` on the `sdks/go` entry, and
none of the other three components sets it. That is not decoration.

release-please's `go` strategy does **not** override the base initial version, which is
`1.0.0` — the `python` and `go-yoshi` strategies both override it to `0.1.0`, plain `go`
does not. So with no prior release, the first `sdks/go` release PR proposes `1.0.0`
regardless of what the commits say, while `sdks/go/README.md`, RFC-0012, and
`release-config-guard.test.ts`'s comment all speak of `v0.1.0`.

**This was observed, not predicted.** Merging the Shipment 1 branch opened
[#136](https://github.com/nimbus-agent/nimbus-sdk/pull/136), titled
`chore(main): release sdks/go 1.0.0`, before this line was added. The pin is what makes the
proposal match the documents. Do not remove it without deciding, deliberately, that Go
starts at v1 — for a Go module that is a commitment to API stability under semver, and the
tag is unretractable once the proxy has served it.

**Exit bar:** a Go release cut from a merged commit as a semver tag, resolving through
the module proxy with a `go.sum` entry and an attestation on the tagged tree. **Met**, and
repeatedly since: every `sdks/go` version from `v0.1.0` onward, `release-go.yml` green on
each.
See [roadmap Phase 3](./ROADMAP.md#phase-3--scale-languages--batteries).

## Shared plumbing

- **`release-please-config.json` grows one component per language SDK**; each tracks
  its own version in `.release-please-manifest.json` and maintains its own
  `CHANGELOG`.
- **release-please assigns a commit to a component by the PATHS it touches, not by its
  scope.** A squashed pull request titled `fix(go):` that also edits one file under
  `sdks/python/` cuts a *Python* patch release whose changelog entry reads `**go:** …` —
  observed on [#155](https://github.com/nimbus-agent/nimbus-sdk/pull/155), which corrected a
  docstring in `sdks/python/src/nimbus_sdk/ipc/ndjson.py` and released `nimbus-dev-sdk`
  0.8.1 for it. Keep a change that spans packages in separate pull requests, or accept that
  every package it touches releases under that one subject line.
- **One such span cannot currently be avoided.** `sdks/typescript/scripts/stability-rules.test.ts`
  pins the export count of all three API-surface goldens, so a Python or Go surface change
  must also edit that TypeScript file. Under a releasing type it therefore cuts a TypeScript
  release too, with a changelog entry naming the other binding: `@nimbus-dev/sdk` 1.28.0 and
  1.29.0 list `nimbus_sdk.jmap_fastmail` (#239) and Go's `jmapfastmail` (#244). Decoupling
  the pins is a [recorded follow-up](./ROADMAP.md#recorded-follow-ups).
- **Draining a queue of release PRs: run the `Release Drain` workflow.** Because every
  component's version lives in the *same* `.release-please-manifest.json`, merging one
  release PR leaves the others based on a stale `main`, and GitHub shows them as
  conflicted. That resolves itself — `always-update: true` makes release-please rebase
  the survivors on its next run, usually within a minute — but each rebase restarts the
  full cross-OS CI matrix. Draining N release PRs by hand is therefore N sequential
  matrix runs with a person waiting between them.

  [`release-drain.yml`](../.github/workflows/release-drain.yml) is a manual
  `workflow_dispatch` that arms `gh pr merge --auto --squash` on every open
  release-please PR, so each lands itself the moment its own checks pass, in whatever
  order they finish. Run it when you have decided to ship.

  It is **not** armed automatically when a release PR opens, and that is deliberate:
  doing so would make every merged `feat:` publish itself once green. Publishing here
  cannot be undone — npm refuses to unpublish after 72h, and `proxy.golang.org` caches a
  Go tag permanently — so the decision of *when* to ship stays with a person. The
  workflow only removes the waiting.

  **Do not "fix" the shared manifest with `separate-pull-requests: false`.** A grouped
  release PR looks like the obvious answer and fails silently in the publishing
  direction: its default title pattern omits `${version}`, so release-please cannot parse
  a version out of its own merged title and skips creating the release and tag — the
  manifest updates, the PR looks merged, and nothing publishes
  ([googleapis/release-please#2712](https://github.com/googleapis/release-please/issues/2712),
  open). `sdks/typescript/scripts/release-config-guard.test.ts` pins the key and carries
  the full reasoning.
- **A release tagged but not published.** A run's release-please step acts on every
  release PR merged by the time it executes, not only on the push that started the run.
  Merge release PR B while the run for A is still in flight (by hand, or by
  `Release Drain` landing two PRs close together) and A's run can cut B's tag and GitHub
  release while its publish job builds A's commit, where B's version has not been bumped.
  The version preflight refuses that, correctly; B's own run then finds the tag already
  cut and publishes nothing. Observed 2026-12-11 with create-connector 0.4.0.

  The publish jobs deliberately build `github.sha` rather than the released commit: npm
  provenance and PyPI attestations name the commit the run was triggered on, so building
  any other commit would attest a source the artifact was not built from. To recover, once
  nothing more is merging:

  1. `gh release delete <tag> --cleanup-tag --yes` (only while the version is not on the
     registry; a published version is final).
  2. On B's merged release PR, swap the `autorelease: tagged` label for
     `autorelease: pending`.
  3. `gh workflow run release.yml --ref main`. Its release-please step re-cuts the tag and
     its publish job builds `main`'s head, which carries B's version.

  To avoid it, merge release PRs one at a time and let each `Release` run finish first.
- **The npm publish machinery is factored into two composite actions**, not a reusable
  workflow: [`npm-publish-preflight`](../.github/actions/npm-publish-preflight/action.yml)
  asserts (before `npm publish` runs) that an OIDC token is present, that npm meets the
  `11.5.1` trusted-publishing floor, and — when given `expected-version` — that the
  package's declared version matches the version release-please released;
  [`verify-npm-publish`](../.github/actions/verify-npm-publish/action.yml) installs the
  just-published package from the registry into a clean tree and runs
  `npm audit signatures`, retrying to ride out packument and attestation propagation lag.
  Both npm publish jobs in `release.yml` — `publish` and `publish-create-connector` —
  call the same two actions, so the genuinely duplicated machinery (a `npm ↔ npm`
  problem, not a three-language one) is defined once.

  **A composite action's `run:` steps do not inherit the calling job's
  `defaults.run.working-directory`.** Each caller therefore passes `working-directory` to
  `npm-publish-preflight` explicitly. Without it, the preflight reads the workspace root's
  `package.json` instead of the package being published, which fails confusingly at best
  and passes falsely if the two versions ever coincide. `release-workflow-guard.test.ts`
  derives the expected value from each job's own default, and both actions' comments record
  why their retries and guards are shaped as they are.

  **No workflow in `.github/workflows/` declares `workflow_call`, and that is deliberate
  and permanent, not an omission awaiting correction.** PyPI's Trusted Publisher does not
  support it — [PyPI's troubleshooting guide](https://docs.pypi.org/trusted-publishers/troubleshooting/)
  states *"reusable workflows cannot currently be used as the workflow in a Trusted
  Publisher"* (`warehouse#11096`) — and `publish-python` has no token fallback:
  `environment: pypi` plus `id-token: write` is its entire authentication story. A
  composite action runs as steps inside the caller's own job, leaving the OIDC identity
  untouched, which is why that shape works where a called workflow would not. Python and
  Go share nothing with npm or each other here regardless: PyPI builds and gates dists
  then verifies a PEP 740 attestation, and Go does not publish at all, it attests an
  archive and resolves through the module proxy — three disjoint publish mechanics with
  only `harden-runner` in common, and each job's egress allowlist is its own. See
  [roadmap Phase 3](./ROADMAP.md#phase-3--scale-languages--batteries).

  **The preflight pattern, not the code, is what generalizes.** Every publish path
  asserts, before publishing, that the OIDC identity is present — and those that know
  their version ahead of time also assert it matches the release. create-connector and
  Python fall into that second group: `publish-create-connector`'s preflight is passed
  `expected-version` from release-please's `cc_version` output, and `publish-python`'s
  inline preflight compares against `py_version` the same way. `publish` (the TypeScript
  SDK) is the one path that is not: release-please exposes no `ts_version` output, since
  the SDK's version is resolved only *after* publishing (see "Resolve published
  version"), so its preflight call omits `expected-version` and only the OIDC check runs.
  npm implements the shared assertions in `npm-publish-preflight`, called from both npm
  jobs; Python implements the same checks inline in `publish-python`'s own preflight step,
  because it has exactly one caller and factoring a single-use step buys indirection, not
  reuse. A future language adds its own registry's version of the same assertions rather
  than trying to call npm's.
- The conformance suite gates release: an SDK that fails it does not publish. See
  [SECURITY.md](./SECURITY.md#multi-language-supply-chain) for the supply-chain posture
  and [GOVERNANCE.md](./GOVERNANCE.md#how-a-language-becomes-official) for what makes a
  language "official."
