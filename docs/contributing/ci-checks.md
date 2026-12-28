# What CI checks, and why

One of the [background pages](../CONTRIBUTING.md#background-pages). What to run after which change is
a table in [CLAUDE.md](../../CLAUDE.md#after-a-change); this page explains the checks behind it.

## The stability matrix

**`docs/stability-matrix.md` is generated and gated.** Regenerate it with
`bun run build && bun run stability:matrix` from the repository root after any surface
or `docs/modules/*.md` change; `stability-matrix.test.ts` fails the pull request when
the committed page no longer matches a fresh render. Every cell is read from the three
API-surface goldens on every render — never stored in the page — so there is no cell to
go stale, only a `covers:` claim that can miss a module. **A row whose tiers differ
across bindings needs a `<!-- tier-note: … -->` on its `docs/modules/` page saying why,
and a row whose tiers agree must not carry one** — the render throws in both cases. A
`—` gap needs no note. The reasoning is in `docs/ARCHITECTURE.md`'s design record.

## One source file, one capability page

**One source file maps to exactly one capability page.** The matrix's claim unit is the
defining module, resolved the same way `docs-coverage.test.ts` already resolves a
`covers:` comment — so a file claimed by two pages, or two files that both need the same
page's story, is a modeling error, not a matrix bug. Either remedy is legitimate:
split the file so each half has its own page, or merge the pages so one page claims
both files — a file that resists splitting usually means the two capabilities are
really one.

## The checks on the public surface

**Five checks guard the TypeScript surface, across two workflows, and they fire on
different things.** Do not think of them as one checklist — a change can trip any
subset. Four live in `ci.yml`:

- **A new or changed *export*** trips one: regenerate `docs/api-surface.md` with
  `bun run api:surface` (`sdks/typescript/scripts/api-surface.test.ts`). This is the
  only gate with export granularity. Note `api-surface.md` also lists `private`
  members, so an internal-only change to a published class still fails it until you
  re-run `api:surface`. Since [RFC-0015](../rfcs/0015-tiered-stability.md), this
  golden also records every export's resolved stability tier — see the
  [TypeScript surface](./typescript-surface.md) page for the declaration mechanism.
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
render of `docs/stability-matrix.md` no longer matches the committed page (see
[the stability matrix](#the-stability-matrix) above). A tier change in *any* of the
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
  change](../CONTRIBUTING.md#stacking-a-multi-part-change)) — implemented in the
  pure `stability-rules.ts` next to it. It diffs `docs/api-surface.md`,
  `docs/api-surface-python.md` and `docs/api-surface-go.md`, base → head, against
  [RFC-0015](../rfcs/0015-tiered-stability.md)'s rule table, so unlike the other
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
of its own — see the [Go surface](./go-surface.md) page — but it is a golden-file comparison
against `docs/api-surface-go.md` plus a package-coverage assertion, not one of these
five. **All three bindings now gate their surface, and no two do it the same way.** Go
compares `docs/api-surface-go.md` against a walker's live output and asserts its
`packages` list covers every non-internal package. Python compares
`docs/api-surface-python.md` against a generator that imports each published root, and
additionally asserts that the import roots on disk are the nine documented — a tenth
root would leave the golden file matching while a whole surface went unrecorded. Neither
is one of the five above, which read TypeScript only — except the fifth's surface-diff
half, which reads all three.

## Which jobs a pull request runs

**A pull request runs only the CI jobs its paths reach.** `ci.yml`'s `changes` job
evaluates [`.github/path-filters.yml`](../../.github/path-filters.yml), and each heavy job runs
only when its filter matches. A push to `main` always runs everything, because a branch
does not have to be up to date to merge, so the merged tree can differ from the tested one.
A filter that is too narrow fails *open*: the job is skipped and `ci-complete` stays green.
The filters are therefore deliberately generous, and `path-filters.test.ts` holds the
couplings that are easy to forget. For example, `docs/spec/` reaches every binding and the
scaffolder, and `sdks/go/README.md` reaches `build-test` because `corpus-parity.test.ts` gates
prose in it. `ci-complete` accepts a skipped job only if the `changes` job itself succeeded. The
checks `main` requires (the `General` ruleset) are `ci-complete`,
`Analyze (javascript-typescript)`, `cla` and `commit-guard`, and merges are squash-only.

## Reproducing CI from a worktree

**A worktree under `.claude/worktrees/` silently borrows the parent checkout's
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
