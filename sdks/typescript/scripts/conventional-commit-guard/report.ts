/** What the guard prints about each rule. */

import type { AggregateVerdict } from "../conventional-commit.ts";
import type { requiredFor, SurfaceChange } from "../stability-rules.ts";
import { out } from "./output.ts";
import { MAX_PAGES, PER_PAGE, type PullRequestRef } from "./pull-request.ts";
import { RELEASE_BRANCH } from "./target.ts";

/** The carried-commits rule's reading of the pull request. */
export function printCarried(
  target: PullRequestRef,
  fetched: { commits: readonly unknown[]; truncated: boolean },
  verdict: AggregateVerdict,
): void {
  out(`PR #${target.number} → ${RELEASE_BRANCH}\n`);
  out(`  subject:  ${target.title}\n`);
  out(`  commits:  ${fetched.commits.length}${fetched.truncated ? " (truncated)" : ""}\n`);
  out(`  declared: ${verdict.declared}\n`);
  out(`  carried:  ${verdict.required}\n`);

  if (fetched.truncated) {
    out(
      `\nnote: only the first ${PER_PAGE * MAX_PAGES} commits were read, so a stronger ` +
        `change further down would not be seen.\n`,
    );
  }

  if (verdict.opaque.length > 0) {
    out(`\nnote: ${verdict.opaque.length} commit(s) are not Conventional Commits, so their\n`);
    out("      release impact cannot be read. release-please ignores them too, so they do\n");
    out("      not change the required bump — but a feature hidden in one is invisible here:\n");
    for (const line of verdict.opaque) {
      out(`      ${line}\n`);
    }
  }
}

/** What the surface diff asks of the subject. */
export function printSurface(
  baseSha: string,
  changes: readonly SurfaceChange[],
  required: ReturnType<typeof requiredFor>,
): void {
  if (baseSha === "") {
    out("\nnote: GITHUB_BASE_SHA is not set, so this is not running on a pull request; ");
    out("skipping the surface-tier rule.\n");
  } else if (changes.length > 0) {
    out(
      `\nsurface:  ${changes.length} change(s) across the goldens, requiring at least ` +
        `"${required.impact}"\n`,
    );
  }

  for (const notice of required.notices) {
    out(`::notice::${notice}\n`);
  }
}
