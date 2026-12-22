/** Every corpus guard and runner is in the list the CI conformance job runs. */

import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readFromRepo, repoRoot } from "./paths.ts";

describe("CI runs every corpus guard", () => {
  /**
   * `ci.yml`'s `conformance` job names the guards it runs in a hand-maintained list. A new
   * guard left out of it never records, and the reconciler then reports the corpus as
   * claimed-but-unexecuted — a real failure, but one that only appears in CI, several
   * minutes after the mistake, in a job whose name gives no hint that a list needs editing.
   *
   * This is the same shape as Go's `cmd/main.go` packages list and the test that holds it:
   * a hand-maintained enumeration is fine, provided something refuses to let it fall behind.
   */
  test("every recording guard is in the conformance job's list", () => {
    // "Corpus guard" is defined by what it DOES, not by its name: a guard that calls
    // `createRecorder` produces an execution record the reconciler expects to see. Guards
    // that record nothing — conventional-commit, deprecation, release-config — are not
    // conformance guards and correctly do not appear in that list.
    const workflow = readFromRepo(join(".github", "workflows", "ci.yml"));
    const recording = readdirSync(import.meta.dir)
      .filter((name) => name.endsWith("-guard.test.ts"))
      .filter((name) =>
        readFileSync(join(import.meta.dir, name), "utf8").includes("createRecorder"),
      )
      .sort();
    expect(
      recording.length,
      "no recording guards found — this would pass vacuously",
    ).toBeGreaterThan(0);
    const missing = recording.filter((name) => !workflow.includes(`scripts/${name}`));
    expect(missing, "a recording guard CI never runs fails reconciliation, not this suite").toEqual(
      [],
    );
  });

  test("every Python corpus runner is in the conformance job's list", () => {
    // The same hazard one language along, and it recurred here before this assertion
    // existed: the TypeScript half of this guard passed while `data-profile`'s Python
    // runner sat outside `ci.yml`'s pytest list, so the corpus was claimed and never
    // executed. A guard that covers one of three lists is a guard that teaches you to
    // trust it further than it goes.
    const workflow = readFromRepo(join(".github", "workflows", "ci.yml"));
    const testsDir = join(repoRoot, "sdks", "python", "tests");
    const runners = readdirSync(testsDir)
      .filter((name) => name.startsWith("test_") && name.endsWith("_corpus.py"))
      .sort();
    expect(runners.length, "no Python runners found — this would pass vacuously").toBeGreaterThan(
      0,
    );
    const missing = runners.filter((name) => !workflow.includes(`tests/${name}`));
    expect(missing, "a Python corpus runner CI never runs fails reconciliation").toEqual([]);
  });
});
