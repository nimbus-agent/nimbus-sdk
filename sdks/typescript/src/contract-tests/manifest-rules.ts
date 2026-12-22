/**
 * The registry of manifest rules, in the order violations are reported.
 *
 * @moduleStability frozen
 */

import {
  PERMISSIONS_FILESYSTEM,
  PERMISSIONS_FILESYSTEM_KEY,
  PERMISSIONS_KEY,
  PERMISSIONS_NETWORK,
  PERMISSIONS_NETWORK_ENTRY,
  PERMISSIONS_PATH_ENTRY,
  PERMISSIONS_PATHS,
  PERMISSIONS_TYPE,
} from "./permissions-rules.js";
import {
  appendAll,
  arrayEntryRule,
  arrayTypeRule,
  type ManifestRule,
  type ManifestViolation,
  requiredStringRule,
} from "./rule-shapes.js";
import {
  CONTRACT_VERSIONS_ENTRY,
  CONTRACT_VERSIONS_NONEMPTY,
  CONTRACT_VERSIONS_TYPE,
  MIN_VERSION_REQUIRED,
  MIN_VERSION_SEMVER,
  RUNTIME_ENUM,
} from "./runtime-rules.js";

const PERMS: ReadonlySet<string> = new Set(["read", "write", "delete"]);
const HITL: ReadonlySet<string> = new Set(["write", "delete"]);

const REQUIRED_STRING_FIELDS = [
  "id",
  "displayName",
  "version",
  "description",
  "author",
  "entrypoint",
] as const;

/**
 * The manifest rules, in the order their messages are joined.
 *
 * That order is load-bearing: `runContractTests` concatenates the messages, and connector
 * authors read the result. Reordering this table rewords every multi-error failure — which is
 * why the contractVersions rules were appended rather than filed next to the other array rules.
 */
export const MANIFEST_RULES: readonly ManifestRule[] = [
  ...REQUIRED_STRING_FIELDS.map(requiredStringRule),
  RUNTIME_ENUM,
  PERMISSIONS_TYPE,
  arrayEntryRule("permissions", PERMS),
  PERMISSIONS_KEY,
  PERMISSIONS_NETWORK,
  PERMISSIONS_NETWORK_ENTRY,
  PERMISSIONS_FILESYSTEM,
  PERMISSIONS_FILESYSTEM_KEY,
  PERMISSIONS_PATHS,
  PERMISSIONS_PATH_ENTRY,
  arrayTypeRule("hitlRequired"),
  arrayEntryRule("hitlRequired", HITL),
  MIN_VERSION_REQUIRED,
  MIN_VERSION_SEMVER,
  CONTRACT_VERSIONS_TYPE,
  CONTRACT_VERSIONS_NONEMPTY,
  CONTRACT_VERSIONS_ENTRY,
];

/**
 * Every rule a manifest violates, without throwing.
 *
 * Takes `unknown` because a manifest is parsed JSON: the declared type is a claim about a
 * file on disk, not a guarantee. A non-object reports every required-field rule rather than
 * failing, so a binding reaches the whole rule set however malformed the input is.
 */
export function validateManifest(manifest: unknown): ManifestViolation[] {
  const record: Record<string, unknown> =
    typeof manifest === "object" && manifest !== null ? (manifest as Record<string, unknown>) : {};
  const violations: ManifestViolation[] = [];
  for (const rule of MANIFEST_RULES) {
    appendAll(violations, rule.check(record));
  }
  return violations;
}
