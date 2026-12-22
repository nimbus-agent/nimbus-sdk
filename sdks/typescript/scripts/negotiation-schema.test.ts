/**
 * The published negotiation documents exist and the hello schema says what the spec says.
 *
 * **The frozen frame.** `hello.schema.json` must stay outside any version directory. The
 * frozen-shape rule (spec §5) is exactly the kind of constraint a later maintainer tidies away
 * while making the tree look consistent, so it is a failing test rather than only prose.
 */

import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTRACT_HANDSHAKE_EXIT, CONTRACT_VERSIONS } from "../src/contract-version.ts";
import { encodeHello } from "../src/ipc/hello.ts";
import {
  GITHUB_RAW_PREFIX,
  HELLO_SCHEMA,
  HELLO_SCHEMA_PATH,
  newAjv,
  VERSION_PATTERN,
} from "./negotiation-documents.ts";
import { repoRoot } from "./paths.ts";

const readText = (path: string): string => readFileSync(join(repoRoot, path), "utf8");

const SPEC_PATH = "docs/spec/negotiation/v1/contract-version.md";
const NEGOTIATION_DIR = "docs/spec/negotiation";

describe("negotiation guard — the published documents exist", () => {
  test("the normative specification is present", () => {
    expect(existsSync(join(repoRoot, SPEC_PATH)), `${SPEC_PATH} is missing`).toBe(true);
  });

  test("the specification states the reserved exit code the runtime holds", () => {
    expect(readText(SPEC_PATH)).toContain(String(CONTRACT_HANDSHAKE_EXIT));
  });

  test("the specification states the version pattern verbatim", () => {
    expect(readText(SPEC_PATH)).toContain(VERSION_PATTERN);
  });

  test("the spec tree's version directories agree with CONTRACT_VERSIONS", () => {
    // CONTRACT_VERSIONS and the version the spec tree publishes must agree, so that a future
    // v2 path cannot land without the runtime noticing. §3 of the normative document claims a one-to-one correspondence between a contract version and a
    // published docs/spec/<area>/v1/ segment — this is the test that holds that claim to CI. A
    // new spec-tree major must not land while the runtime's supported set stays behind.
    const versionDirs = readdirSync(join(repoRoot, NEGOTIATION_DIR), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^v[0-9]+$/.test(entry.name))
      .map((entry) => entry.name)
      .sort();
    const expected = [...CONTRACT_VERSIONS].map((v) => `v${v}`).sort();
    expect(
      versionDirs,
      "docs/spec/negotiation/'s version directories and CONTRACT_VERSIONS disagree — §3 claims " +
        "a one-to-one correspondence between a contract version and a published v<major>/ " +
        "segment, and a new spec-tree major must not land while the runtime stays behind it.",
    ).toEqual(expected);
  });
});

describe("negotiation guard — the hello schema", () => {
  test("its $id resolves to its own repository path", () => {
    expect(HELLO_SCHEMA["$id"]).toBe(`${GITHUB_RAW_PREFIX}${HELLO_SCHEMA_PATH}`);
  });

  test("is published OUTSIDE any version directory", () => {
    // Spec §5: a v1-only and a v2-only peer must be able to read each other's hello in order to
    // discover they share nothing, so the frame's shape outlives every major. A version segment
    // here would assert the opposite.
    expect(
      /\/v[0-9]+\//.test(HELLO_SCHEMA_PATH),
      `${HELLO_SCHEMA_PATH} has a version segment — the hello frame's shape is frozen across ` +
        "contract majors and must not be filed under one. See the spec's §5.",
    ).toBe(false);
  });

  test("accepts the frame the reference implementation emits", () => {
    const ajv = newAjv();
    const validate = ajv.compile(HELLO_SCHEMA);
    const frame: unknown = JSON.parse(encodeHello(CONTRACT_VERSIONS));
    expect(validate(frame), ajv.errorsText(validate.errors)).toBe(true);
  });

  test("requires the discriminator", () => {
    const ajv = newAjv();
    const validate = ajv.compile(HELLO_SCHEMA);
    expect(validate({ contractVersions: ["1"] })).toBe(false);
    expect(validate({ nimbus: "goodbye", contractVersions: ["1"] })).toBe(false);
  });

  test("is open — unknown members are ignored, not rejected", () => {
    const ajv = newAjv();
    const validate = ajv.compile(HELLO_SCHEMA);
    expect(validate({ nimbus: "hello", contractVersions: ["1"], extra: 1 })).toBe(true);
  });
});
