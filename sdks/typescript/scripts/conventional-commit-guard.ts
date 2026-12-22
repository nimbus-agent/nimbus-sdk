/**
 * CI entry point for two independent Conventional Commit rules: the carried-commits rule
 * in `conventional-commit.ts`, and the tiered-stability rule in `stability-rules.ts`.
 *
 * Thin glue by design: everything decidable for both rules lives in the pure modules next
 * door, under unit test. The parts that need the network, the filesystem and the environment
 * are in `conventional-commit-guard/` — read the event payload, fetch the PR's commits and
 * body, read `docs/rfcs/`, diff the three golden files base → head — and this file runs
 * them in order, prints, and sets the exit code. The two rules compose by both standing: a
 * PR must satisfy whichever demands more, which falls out of running them independently
 * rather than out of any explicit `max`.
 *
 * Carried-commits (`conventional-commit.ts`): the aggregate PR subject that lands on
 * `main` may not declare less release impact than the commits it squashes away.
 *
 * Tiered stability (`stability-rules.ts`): a second requirement derived from the diff of
 * `docs/api-surface.md`, `docs/api-surface-python.md` and `docs/api-surface-go.md`
 * against `GITHUB_BASE_SHA` — see [RFC-0015](../../../docs/rfcs/0015-tiered-stability.md)
 * for the rule table this enforces. A FLOOR, never a certificate: the diff can prove the
 * declared type is not too small, never that it is big enough.
 *
 * Runs on `pull_request` events targeting `main`, from its own workflow —
 * `.github/workflows/commit-subject.yml` (job id `commit-guard`, no `name:` key, so
 * GitHub reports the status check as `commit-guard`, not `commit-subject`) — rather than
 * from `ci.yml`, because this guard reads the PR *title* and must re-run on an `edited`
 * event, which `ci.yml`'s full matrix cannot afford to re-run on every retitle. On
 * anything else it exits 0 with a note rather than being skipped by an `if:` in the
 * workflow: `commit-guard` is a required check (the `General` ruleset on `main`, since
 * 2026-08-25 — see docs/ROADMAP.md), so a run that never reports a check because `if:`
 * skipped the job blocks the PR forever, since GitHub has no way to read "skipped" as
 * "not applicable" for a required check. So the job must always report a real conclusion,
 * and it does so by exiting 0 with an explanatory note rather than by not running at all.
 *
 * Also usable locally against any PR, which is how the carried-commits rule was checked
 * against the release this guard exists to prevent:
 *
 *   GITHUB_REPOSITORY=nimbus-agent/nimbus-sdk GH_TOKEN=$(gh auth token) \
 *     bun run scripts/conventional-commit-guard.ts --pr 59
 *
 * `--help` prints that recipe; `--pr` without a number is an error rather than a fall-back
 * to the event payload, because outside CI there is no event payload and the fall-back
 * printed "nothing to check" and exited 0 — a typo that read exactly like a pass.
 *
 * The tiered-stability half additionally needs `GITHUB_BASE_SHA` set to diff against —
 * without it, that half is skipped with a note rather than treated as a pass.
 *
 * Exit codes: 0 pass or not applicable, 1 a rule failed, 2 the check could not run.
 */
import { checkAggregate } from "./conventional-commit.ts";
import { encodeAnnotation, out } from "./conventional-commit-guard/output.ts";
import { fetchCommits } from "./conventional-commit-guard/pull-request.ts";
import {
  printCarried,
  printSurface,
  surfaceFailuresFor,
} from "./conventional-commit-guard/report.ts";
import { surfaceChanges } from "./conventional-commit-guard/surface.ts";
import {
  EXIT_ERROR,
  EXIT_OK,
  EXIT_VIOLATION,
  resolveTarget,
} from "./conventional-commit-guard/target.ts";
import { requiredFor } from "./stability-rules.ts";

export { citesAnExistingRfc, surfaceChanges } from "./conventional-commit-guard/surface.ts";

async function main(): Promise<number> {
  const env = process.env;
  const target = await resolveTarget(env, process.argv);
  if (typeof target === "number") {
    return target;
  }
  const { pr, apiUrl, repo, token } = target;

  const fetched = await fetchCommits(apiUrl, repo, token, pr.number);
  if (fetched === null) {
    return EXIT_ERROR;
  }

  const verdict = checkAggregate({ title: pr.title, commits: fetched.commits });
  printCarried(pr, fetched, verdict);

  // The tiered-stability rule: a second, independent requirement derived from the diff
  // of the three generated goldens, base → head. It composes with the carried-commits
  // rule above by both standing — a PR must satisfy whichever demands more, which falls
  // out of running the two checks independently rather than out of any explicit `max`.
  const baseSha = env["GITHUB_BASE_SHA"] ?? "";
  const changes = baseSha === "" ? [] : await surfaceChanges(baseSha);
  const required = requiredFor(changes);
  printSurface(baseSha, changes, required);

  const surfaceFailures = surfaceFailuresFor(pr, changes, required);
  if (verdict.ok && surfaceFailures.length === 0) {
    out("\nok — the subject declares at least what the PR carries.\n");
    return EXIT_OK;
  }

  out("\n");
  for (const violation of verdict.violations) {
    out(`FAIL: ${violation}\n\n`);
  }
  for (const failure of surfaceFailures) {
    out(`FAIL: ${failure}\n\n`);
  }
  const allFailures = [...verdict.violations, ...surfaceFailures];
  out(`::error title=Conventional Commit guard::${encodeAnnotation(allFailures.join("\n\n"))}\n`);
  return EXIT_VIOLATION;
}

if (import.meta.main) {
  // `main` throwing (`ensureBaseTree` does, by design, when the base tree can't be
  // fetched or read) is an infrastructure failure, not a rule failure — it belongs to
  // EXIT_ERROR (2), the code this file's own docstring documents for "the check could
  // not run". Left uncaught, an unhandled rejection exits 1, which this guard defines as
  // "a rule failed" — reporting an infrastructure problem as though the PR itself were
  // in violation.
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      out(`error: ${message}\n`);
      process.exit(EXIT_ERROR);
    });
}
