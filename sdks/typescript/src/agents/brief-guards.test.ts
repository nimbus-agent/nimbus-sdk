import { describe, expect, test } from "bun:test";
import { base, FIXTURES } from "../test-support/brief-fixtures.js";
import { AGENT_KIND, AGENT_NAMES } from "./agent-names.js";
import type {
  AgentBrief,
  DecisionsBrief,
  ExpertBrief,
  GlossaryBrief,
  OwnershipBrief,
  WhyBrief,
} from "./brief-composites.js";
import {
  BRIEF_GUARDS,
  isConflictBrief,
  isDecisionsBrief,
  isExpertBrief,
  isGlossaryBrief,
  isOncallBrief,
  isOwnershipBrief,
  isWhyBrief,
} from "./brief-guards.js";

describe("brief guards", () => {
  // Preserved from the original test — exact real-world payloads for the two
  // guards whose kind differs from the singular/plural naming trap.
  test("a well-formed expert brief is accepted", () => {
    expect(
      isExpertBrief({ ...base, kind: "expert", query: { topicOrFile: "x" }, ranked: [] }),
    ).toBe(true);
  });

  test("a brief missing query is rejected — every gateway guard is strict", () => {
    expect(isExpertBrief({ ...base, kind: "expert", ranked: [] })).toBe(false);
  });

  test("the wrong kind is rejected", () => {
    expect(isExpertBrief({ ...base, kind: "impact", query: {}, ranked: [] })).toBe(false);
  });

  test("a conflicts brief carries the singular kind", () => {
    expect(
      isConflictBrief({ ...base, kind: "conflict", query: { file: "a" }, collisions: [] }),
    ).toBe(true);
    expect(
      isConflictBrief({ ...base, kind: "conflicts", query: { file: "a" }, collisions: [] }),
    ).toBe(false);
  });

  // `describe.each`/`test.each` take a mutable `unknown[]`, which both rejects
  // the `readonly` AGENT_NAMES tuple and widens the callback param to `any` —
  // silently erasing type-checking on every `FIXTURES[name]`/`BRIEF_GUARDS[name]`
  // lookup below. Plain loops keep `name` as the literal `AgentName` union.
  for (const name of AGENT_NAMES) {
    describe(name, () => {
      const { brief, distinguishing } = FIXTURES[name];
      const guard = BRIEF_GUARDS[name];

      test("a minimal well-formed brief is accepted", () => {
        expect(guard(brief)).toBe(true);
      });

      for (const field of distinguishing) {
        test(`rejects when ${field} is missing`, () => {
          const broken = { ...(brief as unknown as Record<string, unknown>) };
          delete broken[field];
          expect(guard(broken)).toBe(false);
        });
      }

      test("rejects the wrong kind", () => {
        const wrongKind = {
          ...(brief as unknown as Record<string, unknown>),
          kind: "not-a-kind",
        };
        expect(guard(wrongKind)).toBe(false);
      });

      test("BRIEF_GUARDS[name] is this agent's guard and no other's — accepts only its own brief", () => {
        for (const other of AGENT_NAMES) {
          const expected = other === name;
          expect(guard(FIXTURES[other].brief)).toBe(expected);
        }
      });
    });
  }

  // `expert` grows an item arm alongside its free-text one. Typed, so
  // `tsc --noEmit` is what proves `itemUrl` is part of the contract.
  test("an expert brief may record the item it was asked about", () => {
    const brief: ExpertBrief = {
      ...base,
      kind: "expert",
      query: {
        topicOrFile: "https://acme.atlassian.net/browse/PLAT-9",
        itemUrl: "https://acme.atlassian.net/browse/PLAT-9",
      },
      ranked: [],
    };
    expect(isExpertBrief(brief)).toBe(true);
  });

  test("the free-text expert arm is unchanged", () => {
    const brief: ExpertBrief = {
      ...base,
      kind: "expert",
      query: { topicOrFile: "src/clip.ts" },
      ranked: [],
    };
    expect(isExpertBrief(brief)).toBe(true);
  });

  // `why` answers three input arms and carries one subject field per arm. The
  // guard must accept every valid combination: enforcing "exactly one" here
  // would reject a fourth arm this package has not heard of yet.
  describe("why subject arms", () => {
    const whyBase = {
      ...base,
      kind: "why" as const,
      query: { ref: "https://acme.atlassian.net/browse/PLAT-9", line: null },
      findings: [],
    };
    const itemSubject = {
      itemId: "jira:PLAT-9",
      entityId: "e1",
      number: 9,
      url: "https://acme.atlassian.net/browse/PLAT-9",
      title: "Checkout times out",
      modifiedAt: 1_700_000_000_000,
      service: "jira",
      type: "issue",
    };
    const changeSubject = {
      itemId: "github:acme/web#482",
      entityId: "e2",
      repo: "acme/web",
      number: 482,
      url: "https://github.com/acme/web/pull/482",
      title: "Cache the checkout lookup",
      modifiedAt: 1_700_000_000_000,
    };
    const subject = { repoRoot: "/r", filePath: "src/a.ts", lineNo: 1, symbol: null };

    test("accepts a brief carrying the item subject", () => {
      // Typed, so `tsc --noEmit` proves `itemSubject` is part of the contract —
      // the guard alone would accept an unknown extra field and prove nothing.
      const brief: WhyBrief = { ...whyBase, subject: null, itemSubject };
      expect(isWhyBrief(brief)).toBe(true);
    });

    test("accepts all four valid subject combinations", () => {
      const refArm: WhyBrief = { ...whyBase, subject };
      const changeArm: WhyBrief = { ...whyBase, subject: null, changeSubject };
      const itemArm: WhyBrief = { ...whyBase, subject: null, itemSubject };
      const unresolved: WhyBrief = {
        ...whyBase,
        subject: null,
        changeSubject: null,
        itemSubject: null,
      };
      for (const brief of [refArm, changeArm, itemArm, unresolved]) {
        expect(isWhyBrief(brief)).toBe(true);
      }
    });
  });

  test("an oncall brief whose incident is an array is rejected", () => {
    const broken = { ...FIXTURES.oncall.brief, incident: [] };
    expect(isOncallBrief(broken)).toBe(false);
  });

  // Shapes gateway 12.7.4 emits that the SDK types once omitted. Typed, so `tsc --noEmit`
  // proves each is part of the contract; the guard proves none of them is rejected.
  describe("gateway 12.7.4 shapes", () => {
    test("glossary: an agent-captured term, and the hidden/agent counts", () => {
      const brief: GlossaryBrief = {
        ...FIXTURES.glossary.brief,
        entries: [
          {
            term: "peek",
            definition: "A one-line blame answer.",
            definitionSource: "agent",
            docFreq: 3,
            score: 1,
            serviceSpread: 1,
            firstSeenAt: 1,
            lastSeenAt: 2,
            topSources: [],
            synonyms: [],
            nearMisses: [],
          },
        ],
        stats: {
          total: 1,
          hidden: 2,
          pending: 0,
          vetoed: 0,
          manual: 0,
          agent: 1,
          lastPassAt: null,
          truncatedSources: 0,
        },
      };
      expect(isGlossaryBrief(brief)).toBe(true);
    });

    test("decisions: an agent-extracted decision", () => {
      const brief: DecisionsBrief = {
        ...FIXTURES.decisions.brief,
        entries: [
          {
            id: "d1",
            statement: "Use SQLite",
            rationale: null,
            alternatives: [],
            confidence: 0.9,
            decidedAt: 1,
            hasAdr: false,
            extractionSource: "agent",
            evidence: [],
            explain: [],
            matchedVia: null,
          },
        ],
      };
      expect(isDecisionsBrief(brief)).toBe(true);
    });

    test("ownership: a service with owners, an ambiguous service, and CODEOWNERS", () => {
      const withOwners: OwnershipBrief = {
        ...FIXTURES.ownership.brief,
        service: { id: "pay", owners: [{ value: "@acme/pay", source: "CODEOWNERS" }] },
        codeowners: {
          status: "found",
          owners: ["@acme/pay"],
          file: ".github/CODEOWNERS",
          line: 3,
          lines: [3],
        },
      };
      const ambiguous: OwnershipBrief = {
        ...FIXTURES.ownership.brief,
        service: { ambiguous: ["pay", "billing"] },
        codeowners: { status: "not_fetched" },
      };
      // What a gateway from before the CODEOWNERS answer sent: `{ id }`, no `codeowners`.
      const older: OwnershipBrief = { ...FIXTURES.ownership.brief, service: { id: "pay" } };
      for (const brief of [withOwners, ambiguous, older]) {
        expect(isOwnershipBrief(brief)).toBe(true);
      }
    });
  });

  test("every AGENT_KIND value matches the fixture's kind field", () => {
    for (const name of AGENT_NAMES) {
      const kind = (FIXTURES[name].brief as AgentBrief).kind;
      expect(kind).toBe(AGENT_KIND[name]);
    }
  });
});
