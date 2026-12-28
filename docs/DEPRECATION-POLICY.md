# Deprecation policy

How an export of `@nimbus-dev/sdk` is marked deprecated, how long it survives, and when
it may be removed.

The contract is a shared law that connectors and, eventually, other language bindings
depend on. Changing it is fine. Changing it *without warning* is not.

## The window

An export must be marked deprecated in a **released minor**, and it must still be
present and marked in **a later, separate minor release**, before a major may remove
it. The minor that introduces the marker does not itself satisfy this — a second
release is required. Removal is always a major bump.

```text
1.8.0   mark @deprecated              window opens
1.9.0   still present, still marked   window satisfied
2.0.0   may remove
```

The window is tied to **releases, not the calendar**. This package releases on its own
clock, driven by release-please and Conventional Commits, so a date-based promise is one
the maintainers cannot keep: during a quiet quarter the window would elapse with no
release ever carrying the warning.

Nothing may be removed without passing through this window. "It was obviously unused" is
not an exception — the SDK has third-party consumers it cannot enumerate.

## Marking

A `@deprecated` JSDoc tag on the export, stating three things: the version it was
deprecated in, the replacement, and the earliest version that may remove it.

```ts
/** @deprecated since 1.8.0 — use `newThing` instead. May be removed in 2.0.0. */
export const oldThing = …;
```

Mark the declaration in its own module, not the barrel re-export line (e.g. in
`sdks/typescript/src/index.ts`) — that is where it lives for every consumer, whichever
barrel re-exports it.

Keep the message on the `@deprecated` tag. Any following tag (`@param`, `@see`) ends it.

Wrap any `@`-shaped token in the message — a scoped package name, a handle — in
backticks. The surface extractor treats a whitespace-preceded `@word` as the start of
the next JSDoc tag, exactly as JSDoc and TypeDoc do, so an unwrapped mention truncates
the message there. `use @nimbus-dev/sdk-v2 instead` records as `use`; ``use
`@nimbus-dev/sdk-v2` instead`` records in full. This matters here more than most
places, because the package's own name begins with `@`.

### Ship the marker as `feat:`

The window above is defined in terms of a **released minor**, but release-please cuts
a release only for commit types it treats as version-bumping — `docs:`, `chore:`, and
`test:` cut nothing. The commit that adds a new `@deprecated` marker must therefore be
typed `feat:`, even though the diff is "just" a JSDoc comment: `feat:` is what makes
release-please open the minor release PR that opens this policy's window. A marker
committed as `docs:` or `chore:` passes CI and updates `api-surface.md`, but ships in no
release — the window silently never opens, and a later removal would cite a marking
release that does not exist.

## Visibility

The marker is recorded in [`api-surface.md`](./api-surface.md), the generated snapshot
of every public export:

```markdown
### `oldThing`

**Deprecated:** since 1.8.0 — use `newThing` instead. May be removed in 2.0.0.
```

So **opening and closing a deprecation are both reviewable diffs** in the artifact that
already gates the contract — the same property adds, removals, and signature changes
have. A deprecation that does not show up there has not really been made.

## Tier and deprecation are orthogonal axes

Every export also carries a [stability tier](./rfcs/0015-tiered-stability.md) —
`frozen`, `stable`, or `experimental`. The tier and this policy's deprecation marker are
independent axes, and one export already sits at the intersection:
`createScopedAuditLogger` (and the rest of `audit-logger`'s free-form payload) is
`stable` — a long-shipped, widely-used battery with no spec or corpus behind it — *and*
`` @deprecated since 1.16.0 — use createEmitter from `@nimbus-dev/sdk/diagnostics` instead.
May be removed in 2.0.0. `` at the same time. The tier states what breaking the export
costs; the marker states that it is on its way out. Neither implies the other, and
`audit-logger` stays `stable` rather than dropping to `experimental` — being on its way
out does not make it less battle-tested while it still ships.

## `experimental` exports are exempt from the window

The window above binds `stable` and `frozen` exports. An `experimental` export carries
no such promise: per [RFC-0015's rule table](./rfcs/0015-tiered-stability.md#2-the-rule-table),
it may be removed under a plain `feat:` with no `@deprecated` marker and no waiting
release. This is not an oversight — it is the reason a newly admitted battery
[enters at `experimental`](./INCLUSION-POLICY.md#admission-criteria): the tier exists
precisely so a helper that turns out to be the wrong shape can be walked back without
this policy's ceremony.

### The window's marker check is TypeScript-only

The one thing a guard can check about the window — whether a removed `stable` or
`frozen` export carried a `**Deprecated:**` line in the *base* golden — is readable in
one binding. `docs/api-surface-python.md` records no docstrings and
`docs/api-surface-go.md` records no doc comments, so neither golden carries a
deprecation marker for anything to read. Removing a `stable` or `frozen` Python or Go
export therefore surfaces as a `::notice::` naming the export and asking a reviewer to
confirm the window by hand, not as a pass or a fail — a green run there means "not
checked," not "checked and clean." (The other half of the window — that the marker
*survived* a later, separate release before removal — is unchecked in every binding;
see [RFC-0015 §Problem](./rfcs/0015-tiered-stability.md#the-window-check-is-half-checkable-and-only-in-one-binding).)

## Worked precedents

Real classification calls and the reasoning behind them, so the next similar decision is
cheap.

### `engines: ">=22"` merged as `feat:` — a minor, not a major

Introducing an engine constraint where none existed narrows what the package claims to
support, which is superficially breaking. It merged as a `feat:` commit and shipped in
**1.7.0** (2026-07-26), the minor its classification called for. It is classified
as a minor because:

1. **Nothing stops working.** The SDK is dependency-free types and pure helpers with no
   Node-22-only code. A consumer on Node 20 keeps working — they lose a promise, not a
   capability.
2. **npm's default response to an engine mismatch is a warning**, not a failure.
3. **The excluded line was already end-of-life.** Node 20 ended support 2026-04-30.

The reasoning generalizes: **a narrowing of a support claim is not by itself a breaking
change if no behavior changes.**

**With a caveat.** "npm warns" is not universal — under `engine-strict`, and by default
in some package managers, an engine mismatch is a hard install failure. A consumer on an
excluded line who could install the previous version cannot install the new one. The
classification still holds, because the excluded line was EOL and the alternative was
promising support the project does not test. But it is why a support narrowing warrants
a release note even as a minor, and why the bar is "the excluded line is already EOL"
rather than "we would rather not test it."

### Three agents joining the roster cut 2.0.0

Adding `glossary`, `decisions` and `ownership` to `AGENT_NAMES`
([#279](https://github.com/nimbus-agent/nimbus-sdk/pull/279)) also appended their briefs to
the `AgentBrief` union and added rows to `BriefFor`, and both are `stable`.
[RFC-0015's rule table](./rfcs/0015-tiered-stability.md#2-the-rule-table) treats any change
to an existing `stable` declaration as a signature change, which needs a major. The one
exception is a change that only adds optional members, which
[RFC-0019](./rfcs/0019-additive-signature-changes.md) made a minor, and a new union member
is not an optional member. So the change shipped as `feat!:` and cut 2.0.0.

The minor alternative was to publish the three brief types without adding the agents to the
roster, and it was rejected. The consumer that asked only needed the types, but routing by
name (`BRIEF_GUARDS`, `BriefFor`, `AgentName` narrowing) was judged worth a major now rather
than later. The same rule applies to any future roster addition.

## `manifest.contractVersions` — optional now, required at the next contract major

`manifest.contractVersions` is **optional** in contract `v1`: a manifest that omits it declares
the default set `["1"]`, per
[`spec/negotiation/v1/contract-version.md` §4](./spec/negotiation/v1/contract-version.md#4-declaration).
It becomes **required** at the next contract major, so that no manifest reaches a later gateway
still relying on a default that was written for `v1`.

This is not a deprecation — nothing is marked, and nothing is removed — but it is the same kind
of forward commitment this policy exists to record: the requirement takes effect only at a major
version boundary, never silently within `v1`, and it is written down once, here, rather than
left implicit in the spec section it is linked from.

## `manifest.permissions` — the object form validates now; the type and the array form follow

[RFC-0024](./rfcs/0024-object-form-permissions.md) lets a manifest declare `permissions` as a
`{ network, filesystem }` object. Two separate commitments follow, on different clocks, and they
are recorded separately so neither is mistaken for the other.

- **The `ExtensionManifest.permissions` type widens in a later major.** `validateManifest` and the JSON
  Schema accept the object form today, but the TypeScript type still names only the array form:
  widening a public type breaks consumers that narrow on it, so it waits for a major. Until then
  an author writing the object form casts, or validates the parsed JSON rather than a typed
  literal.
- **The array form is removed at contract `v2`.** It stays valid, with no warning, for the whole
  of contract `v1`. Nothing is marked `@deprecated` in a way that fails a build; the removal takes
  effect only at the contract major boundary, never silently within `v1`.

## Agent briefs — values the gateway sends and the types do not name yet

A new value in a `stable` union is a signature change, and that costs a major
([RFC-0015's rule table](./rfcs/0015-tiered-stability.md#2-the-rule-table)). These wait for the next
one, so that a consumer pays for them once:

| Type | Value | Sent since gateway | Means |
| --- | --- | --- | --- |
| `SelfPersonSource`, and `NegotiateSubject.source` | `"github"` | 12.21.0 | The person is the account the GitHub connector is signed in as |
| `PremortemEpicView.tracker` | `"monday"` | 12.23.0 | The epic is a monday.com item |

Until then a consumer meets them as a string its type does not list. Give every such switch a
default: a gateway can always be newer than the types.

## Relationship to the RFC process

Removing an export is contract-affecting and takes the RFC path in
[GOVERNANCE.md](./GOVERNANCE.md#the-rfc-process). This policy governs the *timing*; the
RFC governs the *decision*. An RFC that proposes a removal must state which release
opened the window.
