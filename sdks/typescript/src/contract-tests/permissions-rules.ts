/**
 * The rules for a manifest's `permissions` object: its keys, network hosts and filesystem paths.
 *
 * @moduleStability frozen
 */

import {
  appendAll,
  describeEntry,
  type ManifestRule,
  type ManifestViolation,
} from "./rule-shapes.js";

/**
 * Object-form `permissions` (RFC-0024). These three patterns are the JSON Schema's, character
 * for character — `docs/spec/schemas/v1/extension-manifest.schema.json` is the source of truth
 * and `scripts/schema-guard.test.ts` holds the two to the same verdict on every corpus case.
 * `\d` in a JavaScript RegExp is ASCII `[0-9]` only (it is the `\p{Nd}` forms that widen), so it
 * is the same set the schema's `[0-9]` names.
 *
 * The 253-character limit is on the HOST part only (the lookahead stops at the first `:`), so a
 * 253-character host with a `:993` suffix is valid. The all-numeric exclusion is on the whole
 * entry, which is what refuses an IPv4 literal that is lexically a valid label sequence.
 */
// The pattern is assembled from named parts so each stays readable; the assembled pattern accepts
// exactly what the JSON Schema's single literal accepts, which `permissions-rules.test.ts` pins against the
// original single-literal form on a corpus plus a generated sweep.
const HOST_LABEL = `[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?`;
const HOST_LENGTH_LOOKAHEAD = `(?=[^:]{1,253}(?::|$))`;
const PORT_SUFFIX = String.raw`(?::(?:6553[0-5]|655[0-2]\d|65[0-4]\d{2}|6[0-4]\d{3}|[1-5]\d{4}|[1-9]\d{0,3}))?`;
const NETWORK_ENTRY = new RegExp(
  String.raw`^${HOST_LENGTH_LOOKAHEAD}${HOST_LABEL}(?:\.${HOST_LABEL})*${PORT_SUFFIX}$`,
);
const NETWORK_ALL_NUMERIC = /^\d+(\.\d+)*(:\d*)?$/;
const PATH_ENTRY = /^(?!(?:[^/\\]*[/\\])*\.\.(?:[/\\]|$))[\s\S]+$/;

const PERMISSION_KEYS: ReadonlySet<string> = new Set(["network", "filesystem"]);
const PATH_LISTS = ["read", "write"] as const;
const FILESYSTEM_KEYS: ReadonlySet<string> = new Set(["read", "write"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** RFC 6901 escaping of one reference token. */
function pointerToken(key: string): string {
  return key.replaceAll("~", "~0").replaceAll("/", "~1");
}

function isNetworkEntry(entry: unknown): boolean {
  return typeof entry === "string" && NETWORK_ENTRY.test(entry) && !NETWORK_ALL_NUMERIC.test(entry);
}

function isPathEntry(entry: unknown): boolean {
  return typeof entry === "string" && PATH_ENTRY.test(entry);
}

/** The object form's `permissions`, or undefined when it is absent or not an object. */
function permissionsObject(manifest: Record<string, unknown>): Record<string, unknown> | undefined {
  const value = manifest["permissions"];
  return isPlainObject(value) ? value : undefined;
}

/** The object form's `filesystem`, or undefined when it is absent or not an object. */
function filesystemObject(manifest: Record<string, unknown>): Record<string, unknown> | undefined {
  const value = permissionsObject(manifest)?.["filesystem"];
  return isPlainObject(value) ? value : undefined;
}

function unknownKeyViolations(
  rule: string,
  object: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  base: string,
  label: string,
): ManifestViolation[] {
  return Object.keys(object)
    .filter((key) => !allowed.has(key))
    .map((key) => ({
      rule,
      path: `${base}/${pointerToken(key)}`,
      message: `unknown ${label} key: ${key}`,
    }));
}

function entryViolations(
  rule: string,
  list: readonly unknown[],
  base: string,
  valid: (entry: unknown) => boolean,
  label: string,
): ManifestViolation[] {
  const violations: ManifestViolation[] = [];
  for (let i = 0; i < list.length; i++) {
    const entry: unknown = list[i];
    if (!valid(entry)) {
      violations.push({
        rule,
        path: `${base}/${i}`,
        message: `invalid ${label}: ${describeEntry(entry)}`,
      });
    }
  }
  return violations;
}

/** The nine `manifest.permissions.*` rules. `type` accepts the array form or the object form. */
export const PERMISSIONS_TYPE: ManifestRule = {
  id: "manifest.permissions.type",
  field: "permissions",
  supersedes: [
    "manifest.permissions.entry",
    "manifest.permissions.key",
    "manifest.permissions.network",
    "manifest.permissions.networkentry",
    "manifest.permissions.filesystem",
    "manifest.permissions.filesystemkey",
    "manifest.permissions.paths",
    "manifest.permissions.pathentry",
  ],
  check: (manifest) => {
    const value = manifest["permissions"];
    return Array.isArray(value) || isPlainObject(value)
      ? []
      : [
          {
            rule: "manifest.permissions.type",
            path: "/permissions",
            message: "manifest.permissions must be an object or an array",
          },
        ];
  },
};

export const PERMISSIONS_KEY: ManifestRule = {
  id: "manifest.permissions.key",
  field: "permissions",
  check: (manifest) => {
    const value = permissionsObject(manifest);
    return value === undefined
      ? []
      : unknownKeyViolations(
          "manifest.permissions.key",
          value,
          PERMISSION_KEYS,
          "/permissions",
          "manifest.permissions",
        );
  },
};

export const PERMISSIONS_NETWORK: ManifestRule = {
  id: "manifest.permissions.network",
  field: "permissions",
  supersedes: ["manifest.permissions.networkentry"],
  check: (manifest) => {
    const value = permissionsObject(manifest)?.["network"];
    return value === undefined || Array.isArray(value)
      ? []
      : [
          {
            rule: "manifest.permissions.network",
            path: "/permissions/network",
            message: "manifest.permissions.network must be an array",
          },
        ];
  },
};

export const PERMISSIONS_NETWORK_ENTRY: ManifestRule = {
  id: "manifest.permissions.networkentry",
  field: "permissions",
  check: (manifest) => {
    const value = permissionsObject(manifest)?.["network"];
    return Array.isArray(value)
      ? entryViolations(
          "manifest.permissions.networkentry",
          value,
          "/permissions/network",
          isNetworkEntry,
          "manifest.permissions.network entry",
        )
      : [];
  },
};

export const PERMISSIONS_FILESYSTEM: ManifestRule = {
  id: "manifest.permissions.filesystem",
  field: "permissions",
  supersedes: [
    "manifest.permissions.filesystemkey",
    "manifest.permissions.paths",
    "manifest.permissions.pathentry",
  ],
  check: (manifest) => {
    const value = permissionsObject(manifest)?.["filesystem"];
    return value === undefined || isPlainObject(value)
      ? []
      : [
          {
            rule: "manifest.permissions.filesystem",
            path: "/permissions/filesystem",
            message: "manifest.permissions.filesystem must be an object",
          },
        ];
  },
};

export const PERMISSIONS_FILESYSTEM_KEY: ManifestRule = {
  id: "manifest.permissions.filesystemkey",
  field: "permissions",
  check: (manifest) => {
    const value = filesystemObject(manifest);
    return value === undefined
      ? []
      : unknownKeyViolations(
          "manifest.permissions.filesystemkey",
          value,
          FILESYSTEM_KEYS,
          "/permissions/filesystem",
          "manifest.permissions.filesystem",
        );
  },
};

export const PERMISSIONS_PATHS: ManifestRule = {
  id: "manifest.permissions.paths",
  field: "permissions",
  supersedes: ["manifest.permissions.pathentry"],
  check: (manifest) => {
    const value = filesystemObject(manifest);
    if (value === undefined) {
      return [];
    }
    const violations: ManifestViolation[] = [];
    for (const key of PATH_LISTS) {
      const list = value[key];
      if (list !== undefined && !Array.isArray(list)) {
        violations.push({
          rule: "manifest.permissions.paths",
          path: `/permissions/filesystem/${key}`,
          message: `manifest.permissions.filesystem.${key} must be an array`,
        });
      }
    }
    return violations;
  },
};

export const PERMISSIONS_PATH_ENTRY: ManifestRule = {
  id: "manifest.permissions.pathentry",
  field: "permissions",
  check: (manifest) => {
    const value = filesystemObject(manifest);
    if (value === undefined) {
      return [];
    }
    // `paths` supersedes this rule as a whole, as the registry declares: one list that is not
    // an array silences the entry check on the other list too, so a binding reports one
    // violation for the structural fault rather than a mix of structural and per-entry ones.
    if (PATH_LISTS.some((key) => value[key] !== undefined && !Array.isArray(value[key]))) {
      return [];
    }
    const violations: ManifestViolation[] = [];
    for (const key of PATH_LISTS) {
      const list = value[key];
      if (Array.isArray(list)) {
        appendAll(
          violations,
          entryViolations(
            "manifest.permissions.pathentry",
            list,
            `/permissions/filesystem/${key}`,
            isPathEntry,
            `manifest.permissions.filesystem.${key} entry`,
          ),
        );
      }
    }
    return violations;
  },
};
