/** The object form of `permissions` (RFC-0024). */

import { describe, expect, test } from "bun:test";
import { validateManifest } from "../contract-tests.js";
import type { ExtensionManifest } from "../types.js";

export const base = (): ExtensionManifest => ({
  id: "demo.ext",
  displayName: "Demo",
  version: "0.1.0",
  description: "Demo extension",
  author: "nimbus",
  entrypoint: "dist/index.js",
  runtime: "bun",
  permissions: ["read"],
  hitlRequired: [],
  minNimbusVersion: "0.1.0",
});

describe("validateManifest — object-form permissions (RFC-0024)", () => {
  const perms = (permissions: unknown) =>
    validateManifest({ ...base(), permissions }).map((v) => ({ rule: v.rule, path: v.path }));

  test("accepts network hosts, host:port and filesystem read/write", () => {
    expect(
      perms({
        network: ["api.x.test", "imap.x.test:993"],
        filesystem: { read: [], write: [] },
      }),
    ).toEqual([]);
    expect(perms({})).toEqual([]);
    expect(perms({ network: [] })).toEqual([]);
  });

  test("still accepts the array form", () => {
    expect(perms(["read", "write"])).toEqual([]);
  });

  test("refuses a wildcard network entry at its own index", () => {
    expect(perms({ network: ["*.x"] })).toEqual([
      { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
    ]);
  });

  test("refuses IP literals, bad ports and a trailing dot", () => {
    for (const entry of [
      "1.2.3.4",
      "1.2.3.4:80",
      "a.com:0",
      "a.com:080",
      "a.com:65536",
      "a.com.",
    ]) {
      expect(perms({ network: [entry] })).toEqual([
        { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
      ]);
    }
    expect(perms({ network: ["a.com:65535", "a1.2b"] })).toEqual([]);
  });

  // The pattern is assembled from named parts. This holds it to the single-literal form it
  // replaced (the JSON Schema's own text, with `[0-9]`), entry by entry: a corpus of edge cases
  // plus every string up to length 5 over an alphabet that exercises each branch.
  test("assembled network pattern gives the same verdict as the original literal", () => {
    const original =
      /^(?=[^:]{1,253}(?::|$))[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*(:(6553[0-5]|655[0-2][0-9]|65[0-4][0-9]{2}|6[0-4][0-9]{3}|[1-5][0-9]{4}|[1-9][0-9]{0,3}))?$/;
    const originalNumeric = /^[0-9]+(\.[0-9]+)*(:[0-9]*)?$/;
    const accepted = (entry: string): boolean => perms({ network: [entry] }).length === 0;
    const reference = (entry: string): boolean =>
      original.test(entry) && !originalNumeric.test(entry);
    const corpus = [
      "a",
      "a.b",
      "-a",
      "a-",
      "a-b.c-d",
      "a..b",
      ".a",
      "a:",
      "a:0",
      "a:1",
      "a:65535",
      "a:65536",
      "a:99999",
      "a:6553",
      "a:655350",
      "a:1:2",
      "1.2.3.4",
      "1a.2",
      "a\n",
      "a.com\n:80",
      "٣.com",
      "a.٣",
      "a.com:٣",
      `${"a".repeat(63)}`,
      `${"a".repeat(64)}`,
      `a${"-".repeat(61)}a`,
      `a${"-".repeat(62)}a`,
    ];
    for (const entry of corpus) expect([entry, accepted(entry)]).toEqual([entry, reference(entry)]);
    const alphabet = ["a", "Z", "0", "5", "-", ".", ":", "6", "\n"];
    let frontier = [""];
    for (let len = 1; len <= 5; len++) {
      frontier = frontier.flatMap((prefix) => alphabet.map((c) => prefix + c));
      for (const entry of frontier) {
        if (accepted(entry) !== reference(entry))
          throw new Error(`verdicts differ on ${JSON.stringify(entry)}`);
      }
    }
  });

  test("applies the 253-character limit to the host part only", () => {
    const host = (n: number) => `${"a".repeat(63)}.`.repeat(3) + "a".repeat(n - 192);
    expect(host(253)).toHaveLength(253);
    expect(perms({ network: [`${host(253)}:993`] })).toEqual([]);
    expect(perms({ network: [`${host(254)}:993`] })).toHaveLength(1);
  });

  test("refuses a non-string network entry", () => {
    expect(perms({ network: [7] })).toEqual([
      { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
    ]);
  });

  test("refuses an unknown key, attributed to the key's own pointer", () => {
    expect(perms({ bogus: [] })).toEqual([
      { rule: "manifest.permissions.key", path: "/permissions/bogus" },
    ]);
  });

  test("refuses a ..-segment path, splitting on / and the backslash", () => {
    expect(perms({ filesystem: { read: ["a/../b"] } })).toEqual([
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/read/0" },
    ]);
    expect(perms({ filesystem: { write: ["a\\..\\b", "..", "ok"] } })).toEqual([
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/write/0" },
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/write/1" },
    ]);
    expect(perms({ filesystem: { read: ["a/..b", "x/./y"] } })).toEqual([]);
    expect(perms({ filesystem: { read: [""] } })).toEqual([
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/read/0" },
    ]);
  });

  test("a superseded child is suppressed by its parent", () => {
    expect(perms("read")).toEqual([{ rule: "manifest.permissions.type", path: "/permissions" }]);
    expect(perms({ network: "x" })).toEqual([
      { rule: "manifest.permissions.network", path: "/permissions/network" },
    ]);
    expect(perms({ filesystem: "x" })).toEqual([
      { rule: "manifest.permissions.filesystem", path: "/permissions/filesystem" },
    ]);
    expect(perms({ filesystem: { read: "x", write: ["a/../b"] } })).toEqual([
      { rule: "manifest.permissions.paths", path: "/permissions/filesystem/read" },
    ]);
    expect(perms({ filesystem: { execute: [] } })).toEqual([
      { rule: "manifest.permissions.filesystemkey", path: "/permissions/filesystem/execute" },
    ]);
  });

  // validateManifest never throws. An entry whose toString is not callable makes String()
  // throw, and parsed JSON can carry one: {"toString": null} is a plain object.
  test("reports an entry String() cannot convert, rather than throwing", () => {
    const hostile = JSON.parse('{"toString":null}') as unknown;
    expect(perms({ network: [hostile], filesystem: { read: [hostile] } })).toEqual([
      { rule: "manifest.permissions.networkentry", path: "/permissions/network/0" },
      { rule: "manifest.permissions.pathentry", path: "/permissions/filesystem/read/0" },
    ]);
    expect(perms([hostile])).toEqual([
      { rule: "manifest.permissions.entry", path: "/permissions/0" },
    ]);
    const cv = validateManifest({ ...base(), contractVersions: [hostile] });
    expect(cv.map((v) => v.path)).toEqual(["/contractVersions/0"]);
    expect(cv[0]?.message).toBe("invalid manifest.contractVersions entry: an object");
  });

  // Spreading one violation per entry into push() passes every one as an argument, and the
  // engine's argument limit is far below what a parsed list can hold: Node throws RangeError
  // near 150,000, Bun near 1,000,000. Sized to fail on Bun; network reaches validateManifest's
  // own append, filesystem.read the pathentry rule's too.
  test("reports every entry of a very long list, rather than throwing", () => {
    const many = Array.from({ length: 1_000_000 }, () => "");
    expect(perms({ network: many })).toHaveLength(1_000_000);
    expect(perms({ filesystem: { read: many } })).toHaveLength(1_000_000);
  });
});
