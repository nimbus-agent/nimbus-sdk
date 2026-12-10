# RFC-0023 — An absent `contractVersions` means the connector does not handshake

- **Status:** accepted
- **Opened:** 2026-12-10
- **Landed:** 2026-12-10, this document and the normative spec
- **Affects:** `docs/spec/negotiation/v1/contract-version.md` §4 (new rule), §5 and §7 (cross-references), `docs/modules/contract-version.md`, `docs/modules/types.md`, `docs/modules/server.md`, the `ExtensionManifest.contractVersions` JSDoc in `sdks/typescript/src/types.ts`, and the JSDoc / docstrings of `NimbusExtensionServer.handshake()`, `performHandshake` and `manifestContractVersions` in the three bindings
- **Pillars:** 1 (the contract), 2 (polyglot SDKs)
- **Builds on:** [RFC-0005](./0005-contract-version-negotiation.md), which made `contractVersions` optional with an absence default, and [RFC-0006](./0006-empty-vs-invalid-negotiation.md), which pinned the algorithm's validation order

## Problem

[`contract-version.md`](../spec/negotiation/v1/contract-version.md) §4 says a manifest MAY omit
`contractVersions` and that absence means `["1"]`. It is silent on the question a connector
author and a host both need answered: **does a manifest that omits the field take part in the §5
handshake?**

Read literally, §4 invites yes. If absence *means* `["1"]`, a connector that omits the field
"declares" `["1"]`, §7 says its running hello must equal its declaration, and so it should write
a hello. A binding or host written from that reading expects a hello from every connector.

The Nimbus gateway does not. Since Nimbus commit `ed77e875f` it performs the handshake only with
an extension whose manifest declares `contractVersions`, and treats an absent field as "no
handshake". That behaviour is what every connector written before the field existed relies on:
none of them writes a hello, and none can be required to. The spec and the one real host
therefore disagree about the same manifest, and the disagreement is silent in both directions:

- A connector author reading §4 who omits the field and also writes a hello gets a hello the host
  never reads, ahead of its first MCP frame.
- A second host written from the spec would wait for a hello that a field-less connector never
  sends, and refuse it under §7 clause 3 ("the hello is malformed or absent").

## Proposal

Add one rule to §4 and keep everything else in it.

**A manifest that omits `contractVersions` does not take part in the §5 handshake.** A host
**MUST NOT** send it a hello and **MUST NOT** expect one. A connector whose manifest omits the
field **MUST NOT** write a hello. **Declaring the field opts in — including `["1"]`.**

The handshake is therefore **opt-in by declaration**. §5 and §7 each gain one sentence saying
they apply only to a connector that declared the field; §8 is unchanged.

### What stays exactly as it is

**"Absence means `["1"]"` stays, and so do `manifestContractVersions` and the two
negotiation-corpus cases `declaration-absent-default` and `declaration-absent-superset`.** The
default has a second job the opt-in rule does not touch: it is the declared set for any
evaluation that needs one, which is what makes the §6 algorithm total. A caller computing
whether a field-less manifest *would* be compatible with a peer announcing `["1","2"]` still gets
an answer, and no binding has to invent a behavior for the absent case. Those corpus cases pin
that evaluation, and they remain correct under the new rule — they say what the declared set is,
not whether a handshake occurs.

So the two facts separate cleanly:

| Question | Answer for an absent field |
|---|---|
| What set does the manifest declare, for evaluation? | `["1"]` (unchanged) |
| Does the connector take part in the handshake? | No (new) |

### JSDoc and docstrings only

No exported signature, schema, rule id, corpus case or reason token changes. The three bindings
gain a sentence on three declarations each — `handshake()` (TypeScript only, since it is the only
binding with that class), `performHandshake` / `perform_handshake` / `PerformHandshake`, and
`manifestContractVersions` / `manifest_contract_versions` / `ManifestContractVersions` — pointing
at the rule. Only `NimbusExtensionServer.handshake()` states that callers **MUST NOT** invoke it for
a manifest that omits the field; the other declarations say to call it only for a manifest that
declares the field, or that the default is for evaluation only. The bindings do not enforce this: `performHandshake` takes a
stream, not a manifest, so it has nothing to check, and adding a manifest parameter would be a
signature change this RFC does not make.

## Compatibility impact

**No binding changes behavior and no wire change occurs.**

| Change | Semver | Who is affected |
|---|---|---|
| A normative sentence in §4, and a cross-reference sentence in each of §5 and §7 | none | A host that expected a hello from a field-less connector, which is not the Nimbus gateway; it now has a written reason to stop. |
| JSDoc / docstring text on three declarations per binding | none | Nobody. `docs/api-surface.md` and its Python and Go counterparts are regenerated only if they embed the doc text. |
| `docs/modules/contract-version.md` wording | none | Nobody. |

The corpus is untouched. Because the rule is about *whether* a hello is exchanged and the corpus
exercises frames and set evaluation, no case distinguishes the two readings, so the rule is
enforced by the spec text and by the one host that implements it, not by a conformance case.

Change class under [GOVERNANCE.md](../GOVERNANCE.md#change-classes): the handshake is a
conformance invariant, so **contract-affecting** — an RFC, at a `none` bump.

## Migration

None. The rule records what the Nimbus gateway already does, so no existing connector and no
existing manifest changes meaning.

A connector author who wants the handshake declares `contractVersions` — `["1"]` is enough. One
who omitted the field and also writes a hello should delete the hello or declare the field; the
first is what the spec now requires of them.

## Alternatives rejected

**Absence means handshake with `["1"]`** — require a hello from every connector and treat the
default as an implicit declaration. Rejected: it is the reading the real host does not implement,
it would make every connector written before the field existed non-conformant the day it
landed, and `v1` permits additive change only.

**Remove the absence default**, so that a field-less manifest has no declared set and the
question never arises. Rejected: the default is what makes §6 total and is pinned by two corpus
cases and by `manifestContractVersions` in all three bindings. Removing it is a breaking change
for a problem that adding one sentence solves.

**Make `performHandshake` take the manifest and refuse to run on an absent field.** Rejected:
it changes an exported signature across three bindings, and the function's job is to exchange
frames over a stream, not to interpret a manifest. The `handshake()` JSDoc `MUST NOT`, with the
pointer on `performHandshake`, puts the obligation on the caller, which already holds the manifest.

**Add a conformance case.** Rejected for now: the corpus kinds (`negotiate`, `hello`,
`declaration`) are pure functions of their inputs, and "no frame is written" is not an output of
any of them. Pinning it would need a new kind, which is a larger change than the rule warrants.

## Out of scope

- **Whether the gateway should warn about a field-less manifest.** That is the gateway's
  contract, in the [Nimbus](https://github.com/nimbus-agent/Nimbus) monorepo.
- **Making `contractVersions` required.** DEPRECATION-POLICY.md records that for the next
  contract major; nothing here moves it.
- **§8.** Unchanged.

An accepted RFC is not frozen prose. If the contract it describes changes later, that is a
new RFC — this one keeps describing the decision as it was made.
