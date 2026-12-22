/**
 * The rules for the runtime, the minimum Nimbus version and the declared contract versions.
 *
 * @moduleStability frozen
 */

import { CONTRACT_VERSION_PATTERN } from "../contract-version.js";
import {
  describeEntry,
  isNonBlankString,
  type ManifestRule,
  type ManifestViolation,
  trimBlank,
} from "./rule-shapes.js";

/**
 * Spelled `[0-9]` and not `\d` on purpose. JavaScript's `\d` is ASCII; Python's and Rust's
 * are Unicode-aware, so a binding transcribing `\d` would accept "١.٢.٣" — a version this
 * implementation rejects — while passing every other fixture in the corpus.
 */
const SEMVER_PREFIX = /^[0-9]+\.[0-9]+\.[0-9]+/;

export const RUNTIME_ENUM: ManifestRule = {
  id: "manifest.runtime.enum",
  field: "runtime",
  check: (manifest) =>
    manifest["runtime"] === "bun" ||
    manifest["runtime"] === "node" ||
    manifest["runtime"] === "python"
      ? []
      : [
          {
            rule: "manifest.runtime.enum",
            path: "/runtime",
            message: 'manifest.runtime must be "bun", "node", or "python"',
          },
        ],
};

export const MIN_VERSION_REQUIRED: ManifestRule = {
  id: "manifest.minNimbusVersion.required",
  field: "minNimbusVersion",
  supersedes: ["manifest.minNimbusVersion.semver"],
  check: (manifest) =>
    isNonBlankString(manifest["minNimbusVersion"])
      ? []
      : [
          {
            rule: "manifest.minNimbusVersion.required",
            path: "/minNimbusVersion",
            message: "manifest.minNimbusVersion is required",
          },
        ],
};

export const MIN_VERSION_SEMVER: ManifestRule = {
  id: "manifest.minNimbusVersion.semver",
  field: "minNimbusVersion",
  check: (manifest) => {
    const value = manifest["minNimbusVersion"];
    if (!isNonBlankString(value) || SEMVER_PREFIX.test(trimBlank(value))) {
      return [];
    }
    return [
      {
        rule: "manifest.minNimbusVersion.semver",
        path: "/minNimbusVersion",
        message: "manifest.minNimbusVersion must start with semver x.y.z",
      },
    ];
  },
};

export const CONTRACT_VERSIONS_TYPE: ManifestRule = {
  id: "manifest.contractVersions.type",
  field: "contractVersions",
  supersedes: ["manifest.contractVersions.nonempty", "manifest.contractVersions.entry"],
  check: (manifest) => {
    const value = manifest["contractVersions"];
    // Absent is valid: the field is optional in v1, and absence means ["1"].
    return value === undefined || Array.isArray(value)
      ? []
      : [
          {
            rule: "manifest.contractVersions.type",
            path: "/contractVersions",
            message: "manifest.contractVersions must be an array",
          },
        ];
  },
};

export const CONTRACT_VERSIONS_NONEMPTY: ManifestRule = {
  id: "manifest.contractVersions.nonempty",
  field: "contractVersions",
  check: (manifest) => {
    const value = manifest["contractVersions"];
    return Array.isArray(value) && value.length === 0
      ? [
          {
            rule: "manifest.contractVersions.nonempty",
            path: "/contractVersions",
            message: "manifest.contractVersions must declare at least one version when present",
          },
        ]
      : [];
  },
};

export const CONTRACT_VERSIONS_ENTRY: ManifestRule = {
  id: "manifest.contractVersions.entry",
  field: "contractVersions",
  check: (manifest) => {
    const value = manifest["contractVersions"];
    if (!Array.isArray(value)) {
      return [];
    }
    const violations: ManifestViolation[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < value.length; i++) {
      const entry: unknown = value[i];
      if (typeof entry !== "string" || !CONTRACT_VERSION_PATTERN.test(entry)) {
        violations.push({
          rule: "manifest.contractVersions.entry",
          path: `/contractVersions/${i}`,
          message: `invalid manifest.contractVersions entry: ${describeEntry(entry)}`,
        });
        continue;
      }
      if (seen.has(entry)) {
        violations.push({
          rule: "manifest.contractVersions.entry",
          path: `/contractVersions/${i}`,
          message: `duplicate manifest.contractVersions entry: ${entry}`,
        });
        continue;
      }
      seen.add(entry);
    }
    return violations;
  },
};
