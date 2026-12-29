/**
 * Holds the CLA workflow's job name to the check `main` requires.
 *
 * The `General` ruleset requires a check called `cla`. The ruleset is not in this repository,
 * so nothing else notices when no job reports under that name. That happened: the job was
 * called `cla-assistant`, only allowlisted authors got a `cla` status, and a contributor who
 * had signed could not be merged although every check they could see was green.
 */
import { expect, test } from "bun:test";
import { parse } from "yaml";
import { readFromRepo } from "./paths.ts";

type Step = { uses?: string; if?: string; with?: Record<string, string> };
type Job = { name?: string; if?: string; steps?: Step[] };

test("the job that checks signatures reports as the required `cla` check", () => {
  const { jobs } = parse(readFromRepo(".github/workflows/cla.yml")) as {
    jobs: Record<string, Job>;
  };
  // One job only: a second one could report `cla` for some authors and hide the gap for others.
  expect(Object.keys(jobs)).toEqual(["cla"]);
  const job = jobs["cla"];
  // A `name:` would replace the job id as the name of the check.
  expect(job?.name).toBeUndefined();
  expect(job?.steps?.some((s) => s.uses?.startsWith("contributor-assistant/github-action@"))).toBe(
    true,
  );
  expect(job?.if).toContain("pull_request_target");
});

test("whoever wrote or opened a pull request is checked after the signatures", () => {
  const { jobs, env } = parse(readFromRepo(".github/workflows/cla.yml")) as {
    jobs: Record<string, Job>;
    env: { CLA_ALLOWLIST: string };
  };
  const steps = jobs["cla"]?.steps ?? [];
  const signing = steps.find((s) => s.uses?.startsWith("contributor-assistant/github-action@"));
  const authors = steps.at(-1);
  expect(authors?.uses).toMatch(/^nimbus-agent\/\.github\/actions\/cla-authors@[0-9a-f]{40}$/);
  // The run of a comment has no pull request; it starts the failed run of the pull request again.
  expect(authors?.if).toBe("github.event_name == 'pull_request_target'");
  expect(authors?.with?.["signatures"]).toBe(signing?.with?.["path-to-signatures"]);
  // The people on the allowlist. Bots need no entry there: the step reads the type of the account.
  expect(authors?.with?.["exceptions"]).toBe(
    env.CLA_ALLOWLIST.split(",")
      .filter((login) => !login.includes("bot"))
      .join(","),
  );
});

test("the third-party action gets a token for the signatures file and nothing else", () => {
  const { jobs } = parse(readFromRepo(".github/workflows/cla.yml")) as {
    jobs: Record<string, Job>;
  };
  const mint = jobs["cla"]?.steps?.find((s) =>
    s.uses?.startsWith("actions/create-github-app-token@"),
  )?.with;
  expect(mint?.["repositories"]).toBe(".github");
  // Without a `permission-*` input the token carries every permission of the app.
  const granted = Object.entries(mint ?? {}).filter(([key]) => key.startsWith("permission-"));
  expect(granted).toEqual([["permission-contents", "write"]]);
});

test("the allowlist exempts the release bot, but nobody whose login merely contains `bot`", () => {
  const { env } = parse(readFromRepo(".github/workflows/cla.yml")) as {
    env: { CLA_ALLOWLIST: string };
  };
  // The action's own matching (`checkAllowList.ts`): exact, or an unanchored pattern with `*`.
  const exempt = (login: string): boolean =>
    env.CLA_ALLOWLIST.split(",").some((entry) =>
      entry.includes("*")
        ? new RegExp(
            entry
              .split("*")
              .map((part) => part.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"))
              .join(".*"),
          ).test(login)
        : entry === login,
    );
  for (const login of ["nimbus-release-bot[bot]", "nimbus-release-bot", "asafgolombek", "claude"]) {
    expect(exempt(login), login).toBe(true);
  }
  for (const login of ["robot", "bot", "botanist", "nimbus-release-bot2", "someone"]) {
    expect(exempt(login), login).toBe(false);
  }
});
