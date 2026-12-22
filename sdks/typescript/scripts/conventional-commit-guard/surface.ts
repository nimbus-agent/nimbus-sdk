/** The surface side of the guard: the three goldens base to head, and what they ask of the pull request. */

import { existsSync, readdirSync } from "node:fs";
import {
  compareImpact,
  impactOfSubject,
  parseConventionalSubject,
} from "../conventional-commit.ts";
import { joinRepo } from "../paths.ts";
import {
  diffSurfaces,
  parseSurface,
  type requiredFor,
  type SurfaceChange,
} from "../stability-rules.ts";
import type { PullRequestRef } from "./pull-request.ts";

/** The three generated goldens the tiered-stability rule diffs. */
const GOLDENS = [
  { path: "docs/api-surface.md", binding: "typescript" },
  { path: "docs/api-surface-python.md", binding: "python" },
  { path: "docs/api-surface-go.md", binding: "go" },
] as const;

/** The golden at `revision`, or "" when it did not exist there. */
function goldenAt(revision: string, path: string): string {
  const shown = Bun.spawnSync(["git", "show", `${revision}:${path}`]);
  // A file absent at the base is not an error: the first shipment to add a golden
  // must read as an all-additions diff, not as a failure to run.
  return shown.exitCode === 0 ? shown.stdout.toString() : "";
}

/**
 * Make `baseSha`'s tree readable, fetching only if it is not already present.
 *
 * The test is `^{tree}`, NOT `git cat-file -t <sha>`. On the `--depth=1` merge-ref
 * checkout CI uses, the base commit exists as a shallow boundary — `cat-file -t`
 * happily answers "commit" — while its tree does not, so `git show <sha>:path` still
 * fails and every golden would read as empty. Every export in the repository would then
 * look newly added. Resolving the tree is what actually proves the read will work.
 */
function ensureBaseTree(baseSha: string): void {
  if (Bun.spawnSync(["git", "cat-file", "-e", `${baseSha}^{tree}`]).exitCode === 0) return;

  const fetched = Bun.spawnSync(["git", "fetch", "--depth=1", "origin", baseSha]);
  if (fetched.exitCode !== 0) {
    throw new Error(
      `could not fetch base ${baseSha}: ${fetched.stderr.toString()}\n` +
        "Running locally against a fork or a remote not named `origin`? Fetch the base " +
        "commit yourself first, then re-run — this guard will then skip the fetch.",
    );
  }

  // The fetch's exit code alone is not proof the tree is now readable: a `git fetch` that
  // exits 0 without landing a readable `<sha>^{tree}` would otherwise fall through
  // silently, and every `goldenAt` call below maps unreadable and absent to the same ""
  // — so every export in the repository would read as newly added, and a PR deleting a
  // frozen export would pass as `feat:`. Re-check rather than trust the exit code.
  if (Bun.spawnSync(["git", "cat-file", "-e", `${baseSha}^{tree}`]).exitCode !== 0) {
    throw new Error(
      `fetched base ${baseSha} but its tree is still not readable — refusing to run the ` +
        "surface-tier rule against an empty base, which would make every export look newly added.",
    );
  }
}

/**
 * The surface changes across all three goldens, base → head (the current worktree).
 *
 * Exported so its cwd-independence is under direct test, without needing the network
 * access the rest of `main` requires — see `conventional-commit-guard.test.ts`.
 */
export async function surfaceChanges(baseSha: string): Promise<SurfaceChange[]> {
  ensureBaseTree(baseSha);
  const changes: SurfaceChange[] = [];
  for (const golden of GOLDENS) {
    const base = parseSurface(goldenAt(baseSha, golden.path));
    // Anchored to the repo root, not cwd: `git show <rev>:<path>` above already resolves
    // `golden.path` against the tree root regardless of cwd, but `existsSync`/`Bun.file`
    // resolve a relative path against cwd — so without this, running the guard from
    // `sdks/typescript/` (its own documented local recipe) read the head golden as "",
    // every export looked unchanged, and the surface-tier rule silently evaluated
    // nothing while still printing "ok".
    const headPath = joinRepo(golden.path);
    const head = parseSurface(existsSync(headPath) ? await Bun.file(headPath).text() : "");
    changes.push(...diffSurfaces(base, head, golden.binding));
  }
  return changes;
}

/**
 * True when `body` cites an RFC whose file exists in the workspace.
 *
 * Exported so its cwd-independence is under direct test — see
 * `conventional-commit-guard.test.ts`.
 */
export function citesAnExistingRfc(body: string): boolean {
  const cited = [...body.matchAll(/RFC-(\d{4})/g)].map((match) => match[1] ?? "");
  if (cited.length === 0) return false;
  // Anchored to the repo root for the same reason as the golden reads above: a
  // cwd-relative `readdirSync("docs/rfcs")` throws when run from `sdks/typescript/`
  // rather than failing open, but it is the same class of bug — a repository-level path
  // that only happens to work from the repo root.
  const present = readdirSync(joinRepo("docs/rfcs"));
  return cited.some((number) => present.some((file) => file.startsWith(`${number}-`)));
}

/** Why the pull request declares less than its surface diff requires; empty when it does not. */
export function surfaceFailuresFor(
  target: PullRequestRef,
  changes: readonly SurfaceChange[],
  required: ReturnType<typeof requiredFor>,
): string[] {
  const declaredSubject = parseConventionalSubject(target.title);
  const declared = declaredSubject === null ? "none" : impactOfSubject(declaredSubject);
  const declaredBreaking = declaredSubject?.breaking ?? false;

  const surfaceFailures: string[] = [];
  if (compareImpact(declared, required.impact) < 0) {
    surfaceFailures.push(
      `the surface diff requires at least "${required.impact}" but the subject declares ` +
        `"${declared}". Changed: ${changes.map((c) => `${c.name} (${c.kind}, ${c.tier})`).join(", ")}`,
    );
  }
  if (required.breaking && !declaredBreaking) {
    surfaceFailures.push(
      "a stable or frozen export was removed, changed or demoted — the subject needs `!`",
    );
  }
  if (required.needsRfc && !citesAnExistingRfc(target.body)) {
    surfaceFailures.push(
      "a frozen module's surface changed — the PR body must cite an RFC-NNNN that exists " +
        "under docs/rfcs/",
    );
  }
  return surfaceFailures;
}
