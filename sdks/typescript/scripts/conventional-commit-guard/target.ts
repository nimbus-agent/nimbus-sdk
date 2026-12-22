/** Which pull request is under check, from the command line, the environment and the event. */

import { out } from "./output.ts";
import { type PullRequestRef, pullRequestFromApi, pullRequestFromEvent } from "./pull-request.ts";

export const EXIT_OK = 0;
export const EXIT_VIOLATION = 1;
export const EXIT_ERROR = 2;

/** The branch whose commit history release-please reads. */
export const RELEASE_BRANCH = "main";

const USAGE = `Usage: bun run scripts/conventional-commit-guard.ts [--pr <number>]

Asserts that the subject which will land on ${RELEASE_BRANCH} — a squashed pull request's
title — is a Conventional Commit and declares at least what its commits carry.

  --pr <number>   check that pull request instead of the current event payload
  --help, -h      print this

Environment:
  GITHUB_REPOSITORY   owner/name (required)
  GITHUB_TOKEN | GH_TOKEN   a token that can read pull requests (required)
  GITHUB_API_URL      defaults to https://api.github.com
  GITHUB_EVENT_NAME / GITHUB_EVENT_PATH   set by Actions; used when --pr is absent

Locally:
  GITHUB_REPOSITORY=nimbus-agent/nimbus-sdk GH_TOKEN=$(gh auth token) \\
    bun run scripts/conventional-commit-guard.ts --pr 59

Exit codes: 0 pass or not applicable, 1 a rule failed, 2 the check could not run.
`;

export interface Target {
  readonly pr: PullRequestRef;
  readonly apiUrl: string;
  readonly repo: string;
  readonly token: string;
}

interface Invocation {
  readonly eventName: string;
  readonly eventPath: string;
  readonly apiUrl: string;
  readonly repo: string;
  readonly token: string;
  /** The value of `--pr`, or undefined when the flag was not given. */
  readonly prFlag: string | undefined;
}

/** The settings of this run, or the exit code of one that stops here. */
function readInvocation(env: NodeJS.ProcessEnv, argv: readonly string[]): Invocation | number {
  const eventName = env["GITHUB_EVENT_NAME"] ?? "";
  const eventPath = env["GITHUB_EVENT_PATH"] ?? "";
  const repo = env["GITHUB_REPOSITORY"] ?? "";
  const token = env["GITHUB_TOKEN"] ?? env["GH_TOKEN"] ?? "";
  const apiUrl = env["GITHUB_API_URL"] ?? "https://api.github.com";

  if (argv.includes("--help") || argv.includes("-h")) {
    out(USAGE);
    return EXIT_OK;
  }

  // Presence and value are tracked separately. `--pr` as the last argument leaves the value
  // `undefined`, and treating that as "no flag given" fell through to the event-payload
  // branch, which outside CI prints "nothing to check" and exits 0 — the shape of a pass.
  const prFlagIndex = argv.indexOf("--pr");
  const prFlagGiven = prFlagIndex !== -1;
  const prFlag = prFlagGiven ? argv[prFlagIndex + 1] : undefined;

  if (prFlagGiven && prFlag === undefined) {
    out("error: --pr expects a pull request number, e.g. --pr 59\n");
    return EXIT_ERROR;
  }

  if (repo === "") {
    out("error: GITHUB_REPOSITORY is not set\n");
    return EXIT_ERROR;
  }
  if (token === "") {
    out("error: neither GITHUB_TOKEN nor GH_TOKEN is set\n");
    return EXIT_ERROR;
  }
  return { eventName, eventPath, apiUrl, repo, token, prFlag };
}

/** The pull request `run` names, null when it cannot be read, or an exit code. */
async function lookUp(run: Invocation): Promise<PullRequestRef | null | number> {
  const { eventName, eventPath, apiUrl, repo, token, prFlag } = run;
  if (prFlag !== undefined) {
    const number = Number.parseInt(prFlag, 10);
    if (!Number.isInteger(number) || number <= 0) {
      out(`error: --pr expects a positive integer, got "${prFlag}"\n`);
      return EXIT_ERROR;
    }
    return pullRequestFromApi(apiUrl, repo, token, number);
  }
  if (eventName !== "pull_request" && eventName !== "pull_request_target") {
    // Not skipped — see the note at the top of the entry script about `ci-complete`.
    out(`Not a pull request event (${eventName || "none"}); nothing to check.\n`);
    return EXIT_OK;
  }
  if (eventPath === "") {
    out("error: GITHUB_EVENT_PATH is not set\n");
    return EXIT_ERROR;
  }
  return pullRequestFromEvent(eventPath);
}

/** The pull request the rules apply to, or the exit code of a run that has none. */
export async function resolveTarget(
  env: NodeJS.ProcessEnv,
  argv: readonly string[],
): Promise<Target | number> {
  const run = readInvocation(env, argv);
  if (typeof run === "number") return run;

  const pr = await lookUp(run);
  if (typeof pr === "number") return pr;
  if (pr === null) {
    out("error: could not read the pull request's title and base branch\n");
    return EXIT_ERROR;
  }

  if (pr.baseRef !== RELEASE_BRANCH) {
    out(
      `PR #${pr.number} targets ${pr.baseRef}, not ${RELEASE_BRANCH}; ` +
        `release-please does not read that branch, so the rules do not apply.\n`,
    );
    return EXIT_OK;
  }
  return { pr, apiUrl: run.apiUrl, repo: run.repo, token: run.token };
}
