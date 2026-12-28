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

type Job = { name?: string; if?: string; steps?: { uses?: string }[] };

test("the job that checks signatures reports as the required `cla` check", () => {
  const { jobs } = parse(readFromRepo(".github/workflows/cla.yml")) as {
    jobs: Record<string, Job>;
  };
  // One job only: a second one could report `cla` for some authors and hide the gap for others.
  expect(Object.keys(jobs)).toEqual(["cla"]);
  const job = jobs["cla"];
  // A `name:` would replace the job id as the name of the check.
  expect(job?.name).toBeUndefined();
  expect(
    job?.steps?.some((s) => s.uses?.startsWith("contributor-assistant/github-action@")),
  ).toBe(true);
  expect(job?.if).toContain("pull_request_target");
});
