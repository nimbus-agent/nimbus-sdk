# RFC-0024 — Object-form `permissions` in the manifest

- **Status:** accepted
- **Opened:** 2026-12-10
- **Landed:** 2026-12-10, this document, the rule registry, the manifest JSON Schema, the `manifest` corpus and `validateManifest`
- **Affects:** `docs/spec/rules/v1/manifest-rules.json` and its README, `docs/spec/schemas/v1/extension-manifest.schema.json`, the `manifest` conformance corpus and its `index.schema.json`, the TypeScript `validateManifest` / `runContractTests`, a `//` comment on `ExtensionManifest.permissions` in `sdks/typescript/src/types.ts` (the type itself is unchanged), `docs/DEPRECATION-POLICY.md`, and the two `tools/create-connector` templates — the Python one's manifest moves to `{"network": []}`, the TypeScript one keeps its array and gains a comment
- **Pillars:** 1 (the contract), 2 (polyglot SDKs)
- **Builds on:** [RFC-0002](./0002-manifest-rule-registry.md), which published the rule registry this RFC extends

## Problem

The published manifest contract says `permissions` is an array whose entries are `read`,
`write` or `delete`. The Nimbus gateway does not read that field that way. It requires an
object, `{ network: string[], filesystem: { read: string[], write: string[] } }`, and what it
does with the array form is the motivation here: it accepts the array, **grants nothing**, and
hard-disables the extension. A manifest that passes `validateManifest` can therefore be one the
gateway will never run.

This RFC records that observed behaviour only. It restates what the gateway does, not how, and
the contract it adds is written here from the SDK's side.

The generator (`create-nimbus-connector`) already emits the object form, so today it cannot
produce a manifest that passes this package's own validator.

## The decision

**Accept both.** The object form is added to the contract and documented. The array form stays
valid and is deprecated.

### The grammar

- The object form has two keys, `network` and `filesystem`; any other key is refused. Both are
  optional, so `{}` is valid.
- `filesystem` is an object with two keys, `read` and `write`; any other key is refused. Both
  are optional.
- Every member that is present (`network`, `filesystem.read`, `filesystem.write`) is an array.
- A **network entry** is an RFC 1123 hostname, optionally followed by `:port`.
  - A hostname is dot-separated labels. A label is 1 to 63 characters from `[A-Za-z0-9]` and
    `-`, with `-` allowed only between two alphanumerics. The host part, excluding the port, is
    at most 253 characters.
  - A port matches `[1-9][0-9]{0,4}` and is at most 65535. `0`, `080` and `65536` are refused.
  - No wildcard (`*.example.com`), no IP literal (an all-numeric dotted host such as
    `127.0.0.1` is refused) and no trailing dot.
- A **path entry** is a non-empty string with no `..` segment when split on `/` and on `\`.
- Digit classes are written `[0-9]`, never `\d`, so every binding and the JSON Schema agree.

### The rules

All carry `field: "permissions"` and are in the registry, which keeps its id pattern.

| Rule | Fires when | Pointer | Parameterized |
|------|------------|---------|---------------|
| `manifest.permissions.type` | not an object and not an array | `/permissions` | no |
| `manifest.permissions.entry` | array form: an entry outside `read`/`write`/`delete` (unchanged) | `/permissions/<i>` | yes |
| `manifest.permissions.key` | object form: a key other than `network`/`filesystem` | `/permissions/<key>` | yes |
| `manifest.permissions.network` | `network` present and not an array | `/permissions/network` | no |
| `manifest.permissions.networkentry` | an entry violating the network grammar | `/permissions/network/<i>` | yes |
| `manifest.permissions.filesystem` | `filesystem` present and not an object | `/permissions/filesystem` | no |
| `manifest.permissions.filesystemkey` | a `filesystem` key other than `read`/`write` | `/permissions/filesystem/<key>` | yes |
| `manifest.permissions.paths` | `read` or `write` present and not an array | `/permissions/filesystem/<read\|write>` | yes |
| `manifest.permissions.pathentry` | an entry violating the path grammar | `/permissions/filesystem/<read\|write>/<i>` | yes |

Supersession: `type` supersedes all the others; `network` supersedes `networkentry`;
`filesystem` supersedes `filesystemkey`, `paths` and `pathentry`; `paths` supersedes
`pathentry`.

### The JSON Schema

`permissions` becomes `oneOf: [arrayForm, objectForm]`. The wrapper carries no top-level `type`
or `properties`, which keeps the schema-shape reader the structural diff against the TypeScript
type uses from descending into it. The hostname pattern excludes all-numeric dotted forms with
a `not` and applies the 253 limit to the host part by a lookahead, not by `maxLength` on the
whole `host:port` string.

### The conformance corpus

New `manifest/` cases: valid object, empty object, network-only, empty network, a `host:port`
entry and the legacy array; and one invalid case for each rule, plus a wildcard, an IP, port
`0`, port `080`, port `65536`, a 254-character host with a port, an empty path and a `..`
path in both separators. The index schema's violation `path` pattern is widened from
`^/[A-Za-z]+(/[0-9]+)?$` to `^/[A-Za-z]+(/[A-Za-z0-9_-]+)*$` so the nested pointers are legal;
every existing pointer still matches.

## Deprecation: two separate milestones

1. **The array form is removed at the next contract major, `v2`.** Until then it is valid and
   deprecated. This is a statement about the *contract version*.
2. **The TypeScript type `ExtensionManifest.permissions` widens in a later SDK package major.** It
   was planned here for `4.0.0`, which shipped without it. Until then the type is unchanged and the
   object form validates at runtime without being typed. This is a statement about the *package
   major*.

They are different axes and do not move together. Neither is brought forward by this RFC.

## Compatibility impact

**Nothing that validated before stops validating.** Every array that passed still passes, with
the same violations and pointers; the existing `invalid-permissions-not-array` case (`"read"`)
keeps its file name and still fails `manifest.permissions.type`. The change is a widening, so
`feat:`. The one observable difference is the wording of `manifest.permissions.type`'s
`requires` text.

| Change | Semver | Who is affected |
|---|---|---|
| Object form accepted by `validateManifest` and the schema | minor | Connectors that declare it, which the gateway required anyway. |
| Seven new rule ids | none | A binding that enumerates the registry must add them; the rules guard says which. |
| `ExtensionManifest.permissions` type | none now; a later major | Typed callers, later. |

## Out of scope

- Widening the TypeScript type (milestone 2 above).
- Removing the array form (milestone 1 above).
- Any other manifest field, and the gateway's own enforcement of what a grant allows.
