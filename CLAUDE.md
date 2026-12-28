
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

## Where things are

One contract, three bindings and a scaffolder. This file holds the rules every session needs; the
last column names the page that explains why a part has the shape it has. Read that page before you
change the part.

| Part | Source | Published as | Background |
|---|---|---|---|
| TypeScript, the reference binding: eight `exports` entries (`.`, `./testing`, `./ipc`, `./connector-kit`, `./diagnostics`, `./signing`, `./sync`, `./mcp-server`) | `sdks/typescript/src/` | `@nimbus-dev/sdk` on npm | [TypeScript surface](./docs/contributing/typescript-surface.md) |
| Python: nine import roots | `sdks/python/src/nimbus_sdk/` | `nimbus-dev-sdk` on PyPI | [Python surface](./docs/contributing/python-surface.md) |
| Go: ten packages, nothing at the module root | `sdks/go/` | `github.com/nimbus-agent/nimbus-sdk/sdks/go` | [Go surface](./docs/contributing/go-surface.md) |
| The scaffolder, with a TypeScript and a Python template | `tools/create-connector/` | `@nimbus-dev/create-connector` on npm | [The scaffolder](./docs/contributing/scaffolder.md) |
| The contract: schemas, rules, conformance corpora | `docs/spec/` | bundled into the Python and Go packages | the `nimbus-sdk-conformance-corpus` skill |

Two more pages cut across the parts:

- [How the bindings diverge](./docs/contributing/binding-divergence.md): where `ipc`,
  `diagnostics` and `signing` behave differently between TypeScript, Python and Go, and which
  differences are deliberate. Read it before you change behaviour in one binding only.
- [What CI checks, and why](./docs/contributing/ci-checks.md): the checks behind the table
  [After a change](#after-a-change), and how to reproduce CI from a worktree.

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

## After a change

Tests named without a path are in `sdks/typescript/scripts/`.

| You changed | Do this | What catches it |
|---|---|---|
| A TypeScript export, or a `private` member of a published class | `bun run build && bun run api:surface` | `api-surface.test.ts` |
| A Python export | `python scripts/api_surface.py` in `sdks/python/` | `sdks/python/tests/test_api_surface.py` |
| A Go export | `go -C sdks/go run ./internal/apisurface/cmd` | `sdks/go/internal/apisurface/cmd/golden_test.go` |
| The number of exports of any binding | Update the pinned count in `stability-rules.test.ts` | the same test |
| A module that is newly reachable from the published surface, in any binding | Claim it in the `<!-- covers: -->` comment of exactly one page in `docs/modules/` (`py:` and `go:` lines for Python and Go); for TypeScript also add an entry to a table in `sdks/typescript/scripts/smoke-calls/` | `docs-coverage.test.ts`, `smoke-calls.test.ts` |
| Any surface or tier, or a page in `docs/modules/` | `bun run build && bun run stability:matrix` from the repository root | `stability-matrix.test.ts` |
| A fenced `ts` block in `docs/modules/`, `docs/README.md` or `sdks/typescript/README.md` | It must compile on its own against `dist/` | `docs-snippets.test.ts` |
| Anything under `docs/spec/` | `go -C sdks/go generate ./spec` and commit the copy; `python -m pip install -e .` in `sdks/python/` before `pytest`. If no binding behaves differently, the PR title says `docs:` or `test:`: a `fix:` or `feat:` publishes a Go version, because the copy lies in `sdks/go/` | `sdks/go/spec/drift_test.go`; for the JSON files also `sdks/python/tests/test_spec_snapshot.py` |
| A new conformance corpus | An entry for every binding in `docs/conformance-coverage.json`, either a claim or the reason there is none, then `bun run conformance:coverage` | `corpus-parity.test.ts` |
| A template file or the CLI usage text of the scaffolder | `bun run scaffold:test`: two quickstarts and the TypeScript README quote them | `tools/create-connector/src/docs-excerpts.test.ts` |
| Any published surface | The PR title carries the commit type RFC-0015's table asks for; a changed `frozen` module needs an RFC named in the PR body | the `commit-guard` check |

## Conventions / non-negotiables

- **Dependency-free at runtime.** No `dependencies` in `package.json`. If you need
  a helper, inline it — never add a runtime dep to the published surface.
- **No `any`; TypeScript strict.** Use `unknown` for external/cross-boundary data
  and narrow with a type guard. Biome enforces `noExplicitAny` + `noConsole` in
  `sdks/typescript/src/` (tests may log) — see `biome.json`.
- **MIT license.** Do not change the license field.
- Tests live alongside source as `*.test.ts` in `sdks/typescript/src/`.
- **Changing an exported type is a semver-relevant change.** The Conventional Commit type of the
  PR title drives the release, so it must match what the surface diff shows.
- **Every export carries a [stability tier](./docs/rfcs/0015-tiered-stability.md), and there is no
  default**: `frozen`, `stable` or `experimental`. It is declared per module (TypeScript
  `/** @moduleStability <tier> */`, Python `__stability__`, Go `// Stability: <tier>` in the
  package comment) and can be overridden per export. The surface generators fail and name the
  module or package that has none.
- **Put `@moduleStability` immediately above the module's first export, never directly above an
  `import`.** `tsc` drops that comment together with an import it elides, and the tier is gone from
  the `.d.ts`. [How it happened, and what is still exposed](./docs/contributing/typescript-surface.md#a-tier-tag-directly-above-an-import-can-vanish).
- **One source file maps to exactly one capability page** in `docs/modules/`: split the file or
  merge the pages, never claim a file twice. A page whose tiers differ across bindings needs a
  `<!-- tier-note: … -->` saying why, and one whose tiers agree must not carry one.
- **The names under the other eight Python import roots are not re-exported from `nimbus_sdk`, and
  must not be.** Each root is a separate surface. Only `diagnostics` has a test for this
  (`sdks/python/tests/test_diagnostics.py`); for the other roots a hoisted name shows up as a new
  line in `docs/api-surface-python.md`, and review must refuse it.
- **Python reads the spec from `src/nimbus_sdk/_data/spec`, not from `docs/spec`.**
  `spec_root()` prefers that bundled copy; it is gitignored and regenerated by the
  hatch build hook. So after editing anything under `docs/spec/`, run
  `python -m pip install -e .` from `sdks/python/` **before** `pytest` — otherwise the
  corpus tests read the previous snapshot and pass while executing none of your changes.
  `test_spec_snapshot.py` is the one test that then fails and tells you to reinstall, so run the
  whole suite, not one file. It compares the JSON files only: the snapshot holds no Markdown.
  CI never hits this: it installs into a clean checkout.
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
  the suite is stdlib `testing` only — no testify, no `x/tools`.
- **A pull request runs only the CI jobs its paths reach** (`.github/path-filters.yml`); a push to
  `main` runs everything. A filter that is too narrow fails open: the job is skipped and
  `ci-complete` stays green, so keep the filters generous. `main` requires `ci-complete`,
  `Analyze (javascript-typescript)`, `cla` and `commit-guard`, and merges are squash-only.
- **A worktree under `.claude/worktrees/` silently borrows the parent checkout's
  `node_modules`**, so a dependency nobody declared resolves on your machine and fails in CI. To
  reproduce CI honestly, clone the branch outside the repository and
  [follow the recipe](./docs/contributing/ci-checks.md#reproducing-ci-from-a-worktree).
- **Dependency updates are manual, in periodic bulk PRs.** Dependabot only raises alerts. Follow
  [Updating dependencies](./docs/CONTRIBUTING.md#updating-dependencies): it says which command
  shows what is outdated, which files are never hand-edited, and why the scaffolder's templates
  need their own check.
- **Delete design specs and plans once their work ships.** `docs/superpowers/` holds only
  design work that has not shipped yet; git history keeps the rest. First move what is still
  useful: decisions and rejected alternatives to the design record in
  [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md#design-record), anything deferred to the roadmap's
  [recorded follow-ups](./docs/ROADMAP.md#recorded-follow-ups), contributor rules to this file or
  `docs/CONTRIBUTING.md`. A source comment never cites "the design" or "the plan": it states the
  reason inline or points at one of those documents.
- **Keep this file short.** It is loaded into every session. A rule goes here in a sentence or two;
  its history, measurements and exceptions go to a page in `docs/contributing/`.

## Relationship to other repos

- [`Nimbus`](https://github.com/nimbus-agent/Nimbus) — gateway/CLI monorepo, the
  first-party consumer; its connectors depend on `@nimbus-dev/sdk`. For local
  co-development, the monorepo's `bun run platform:link` `bun link`s a sibling
  `../nimbus-sdk` checkout.

## Releasing

**Four release-please components release independently**, one per package: merged Conventional
Commits open a release PR *per component*, and merging one tags and publishes only that component.
[`docs/RELEASING.md`](./docs/RELEASING.md) has the details.

| Component | Package | Registry | Changelog |
|---|---|---|---|
| `sdks/typescript` | `@nimbus-dev/sdk` | npm | `sdks/typescript/CHANGELOG.md` |
| `sdks/python` | `nimbus-dev-sdk` | PyPI | `sdks/python/CHANGELOG.md` |
| `tools/create-connector` | `@nimbus-dev/create-connector` | npm | `tools/create-connector/CHANGELOG.md` |
| `sdks/go` | `github.com/nimbus-agent/nimbus-sdk/sdks/go` | none — a `sdks/go/vX.Y.Z` tag the module proxy serves | `sdks/go/CHANGELOG.md` |

- **release-please writes each changelog from the commit subjects**, so the PR title is where a
  user-facing change is recorded.
- **A commit belongs to a component by the PATHS it touches, not by its scope.** A pull request that
  touches several packages releases each of them under its one subject line, so keep such changes in
  separate pull requests. One case cannot be separated: a Python or Go export count is pinned in
  `stability-rules.test.ts`, so a releasing change to it
  [releases TypeScript too](./docs/RELEASING.md#shared-plumbing).
- **Merging a release PR publishes, and that cannot be undone**, so a maintainer decides when. With
  several open, merge one at a time and let each `Release` run finish first. The `Release Drain`
  workflow does not wait between them, so it can leave a release
  [tagged but not published](./docs/RELEASING.md#shared-plumbing).
- **Never set `separate-pull-requests: false`**: a grouped PR publishes nothing, without an error.
- **No release path uses a long-lived token**, and none may start to: the npm and PyPI jobs
  authenticate over GitHub OIDC, and Go has no publish credential at all.
