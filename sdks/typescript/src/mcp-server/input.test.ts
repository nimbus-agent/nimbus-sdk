import { describe, expect, test } from "bun:test";
import {
  ASK,
  harness,
  INFO,
  modernCall,
  QUESTION,
  SCHEMA,
} from "../test-support/mcp-input-harness.js";
import {
  inputRequired,
  McpInputRequired,
  McpStateError,
  type McpTool,
  type McpToolContext,
  META_SERVER_INFO,
  openState,
  requestDigest,
  sealState,
} from "./index.js";

describe("inputRequired", () => {
  test("is a value a handler returns; elicit builds one form-mode request", () => {
    const asked = inputRequired({ inputRequests: { a: QUESTION }, requestState: "s" });
    expect(asked).toBeInstanceOf(McpInputRequired);
    expect(asked.requestState).toBe("s");
    expect(QUESTION).toEqual({
      method: "elicitation/create",
      params: { mode: "form", message: "Proceed?", requestedSchema: SCHEMA },
    });
    expect(inputRequired({}).inputRequests).toBeUndefined();
  });
});

describe("input requests in the modern era", () => {
  test("the handler's request becomes an input_required result, and nothing is kept", async () => {
    const h = harness([ASK]);
    await h.connection.receive(modernCall(1, "ask"));
    expect(h.sent).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        result: {
          resultType: "input_required",
          inputRequests: { confirm: QUESTION },
          requestState: "state-1",
          _meta: { [META_SERVER_INFO]: INFO },
        },
      },
    ]);
  });

  test("the retry reaches the handler with the answers and the state exactly as sent", async () => {
    const h = harness([ASK]);
    await h.connection.receive(
      modernCall(2, "ask", {
        inputResponses: { confirm: { action: "accept", content: { ok: true } } },
        requestState: "state-1",
      }),
    );
    expect(h.sent[0]).toMatchObject({
      result: {
        resultType: "complete",
        content: [{ text: '[{"confirm":{"action":"accept","content":{"ok":true}}},"state-1"]' }],
      },
    });
  });

  test("a retry with answers and NO state is served: a handler that issued none gets none back", async () => {
    const h = harness([ASK]);
    await h.connection.receive(
      modernCall(1, "ask", { inputResponses: { confirm: { action: "decline" } } }),
    );
    expect(h.sent[0]).toMatchObject({
      result: { content: [{ text: '[{"confirm":{"action":"decline"}},null]' }] },
    });
  });

  test("answers that are not an object and a state that is not a string do not reach the handler", async () => {
    const seen: Array<[unknown, unknown]> = [];
    const spy: McpTool = {
      ...ASK,
      name: "spy",
      handler: (_a, ctx) => {
        seen.push([ctx.inputResponses, ctx.requestState]);
        return { content: [] };
      },
    };
    const h = harness([spy]);
    await h.connection.receive(modernCall(1, "spy", { inputResponses: [1], requestState: 7 }));
    await h.connection.receive(modernCall(2, "spy", { inputResponses: "x", requestState: null }));
    expect(seen).toEqual([
      [undefined, undefined],
      [undefined, undefined],
    ]);
  });

  test("state alone, with nothing to ask, is allowed: the client simply retries", async () => {
    const again: McpTool = {
      ...ASK,
      name: "again",
      handler: () => inputRequired({ requestState: "only-state" }),
    };
    const h = harness([again]);
    await h.connection.receive(modernCall(1, "again", {}, {}));
    expect(h.sent[0]).toMatchObject({
      result: { resultType: "input_required", requestState: "only-state" },
    });
    expect(JSON.stringify(h.sent[0])).not.toContain("inputRequests");
  });

  test.each([
    ["no elicitation capability", {}],
    ["elicitation that is not an object", { elicitation: true }],
    ["url only", { elicitation: { url: {} } }],
  ])(
    "a form request is refused for a client with %s, as a tool error and not a partial result",
    async (_n, capabilities) => {
      const h = harness([ASK]);
      await h.connection.receive(modernCall(1, "ask", {}, capabilities));
      expect(h.sent[0]).toMatchObject({
        result: {
          resultType: "complete",
          content: [{ type: "text", text: "This client cannot be asked for input" }],
          isError: true,
        },
      });
    },
  );

  test("an empty elicitation capability means form support; url mode needs url", async () => {
    const h = harness([ASK]);
    await h.connection.receive(modernCall(1, "ask", {}, { elicitation: {} }));
    expect(h.sent[0]).toMatchObject({ result: { resultType: "input_required" } });
    const url: McpTool = {
      ...ASK,
      name: "url",
      handler: () =>
        inputRequired({
          inputRequests: {
            go: {
              method: "elicitation/create",
              params: { mode: "url", message: "Open", url: "https://example.com" },
            },
          },
        }),
    };
    const g = harness([url]);
    await g.connection.receive(modernCall(1, "url", {}, { elicitation: { form: {} } }));
    await g.connection.receive(modernCall(2, "url", {}, { elicitation: { url: {} } }));
    await g.connection.receive(modernCall(3, "url", {}, { elicitation: {} }));
    expect(g.sent.map((m) => ("result" in m ? m.result["resultType"] : "error"))).toEqual([
      "complete",
      "input_required",
      "complete",
    ]);
  });

  test("neither member, another method, an unknown mode and malformed params are tool errors", async () => {
    const bad: Array<[string, () => McpInputRequired, string]> = [
      [
        "nothing",
        () => inputRequired({}),
        "An input request must carry inputRequests or requestState",
      ],
      [
        "empty",
        () => inputRequired({ inputRequests: {} }),
        "An input request must carry inputRequests or requestState",
      ],
      [
        "sampling",
        () =>
          inputRequired({
            inputRequests: { s: { method: "sampling/createMessage" as never, params: {} } },
          }),
        "Only elicitation/create can be asked of the client",
      ],
      [
        "params",
        () =>
          inputRequired({
            inputRequests: { s: { method: "elicitation/create", params: 5 as never } },
          }),
        "Only elicitation/create can be asked of the client",
      ],
      [
        "mode",
        () =>
          inputRequired({
            inputRequests: { s: { method: "elicitation/create", params: { mode: "voice" } } },
          }),
        "This client cannot be asked for input",
      ],
    ];
    for (const [name, make, text] of bad) {
      const h = harness([{ ...ASK, name, handler: make }]);
      await h.connection.receive(modernCall(1, name));
      expect(h.sent[0], name).toMatchObject({
        result: { content: [{ type: "text", text }], isError: true },
      });
    }
  });

  test("a handler that throws McpStateError is answered with a protocol error, never a tool result", async () => {
    const guarded: McpTool = {
      ...ASK,
      name: "guarded",
      handler: () => {
        throw new McpStateError("bad-mac");
      },
    };
    const h = harness([guarded]);
    await h.connection.receive(modernCall(1, "guarded", { requestState: "forged" }));
    expect(h.sent).toEqual([
      { jsonrpc: "2.0", id: 1, error: { code: -32602, message: "Invalid request state" } },
    ]);
    // The reason is not sent to the client.
    expect(JSON.stringify(h.sent)).not.toContain("bad-mac");
  });
});

describe("a handler that seals its state", () => {
  const KEY = new Uint8Array(32).fill(7);
  const consent: McpTool = {
    name: "delete",
    description: "Deletes after a confirmation",
    inputSchema: { type: "object" },
    handler: (args, ctx: McpToolContext) => {
      const principal = ctx.clientInfo?.name ?? "anonymous";
      const digest = requestDigest("delete", args);
      if (ctx.inputResponses === undefined) {
        return inputRequired({
          inputRequests: { confirm: QUESTION },
          requestState: sealState(
            KEY,
            { nonce: "n-1" },
            { principal, ttlMs: 60_000, requestDigest: digest },
          ),
        });
      }
      const payload = openState(KEY, ctx.requestState, { principal, requestDigest: digest });
      return { content: [{ type: "text", text: JSON.stringify(payload) }] };
    },
  };

  test("the round trip opens; a retry for other arguments, or with a forged state, is a protocol error", async () => {
    const h = harness([consent]);
    await h.connection.receive(modernCall(1, "delete", { arguments: { id: "a" } }));
    const first = h.sent[0];
    const state =
      first !== undefined && "result" in first ? first.result["requestState"] : undefined;
    expect(typeof state).toBe("string");
    const answers = { confirm: { action: "accept", content: { ok: true } } };
    await h.connection.receive(
      modernCall(2, "delete", {
        arguments: { id: "a" },
        inputResponses: answers,
        requestState: state,
      }),
    );
    expect(h.sent[1]).toMatchObject({ result: { content: [{ text: '{"nonce":"n-1"}' }] } });
    await h.connection.receive(
      modernCall(3, "delete", {
        arguments: { id: "b" },
        inputResponses: answers,
        requestState: state,
      }),
    );
    await h.connection.receive(
      modernCall(4, "delete", {
        arguments: { id: "a" },
        inputResponses: answers,
        requestState: `${String(state)}x`,
      }),
    );
    await h.connection.receive(
      modernCall(5, "delete", { arguments: { id: "a" }, inputResponses: answers }),
    );
    for (const i of [2, 3, 4]) {
      expect(h.sent[i], String(i)).toEqual({
        jsonrpc: "2.0",
        id: i + 1,
        error: { code: -32602, message: "Invalid request state" },
      });
    }
  });
});
