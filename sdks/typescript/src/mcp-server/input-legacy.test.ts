/** Input requests on a legacy connection, where the layer asks the client itself. */

import { describe, expect, test } from "bun:test";
import { ASK, harness, modernCall, QUESTION } from "../test-support/mcp-input-harness.js";
import { inputRequired, type McpJsonObject, type McpServerOptions, type McpTool } from "./index.js";

async function openLegacy(
  tools: McpTool[],
  capabilities: McpJsonObject = { elicitation: {} },
  options: Partial<McpServerOptions> = {},
  timeoutMs?: number,
) {
  const h = harness(tools, options, timeoutMs);
  await h.connection.receive({
    jsonrpc: "2.0",
    id: 0,
    method: "initialize",
    params: { protocolVersion: "2025-11-25", capabilities },
  });
  h.sent.length = 0;
  return h;
}

const legacyCall = (id: number, name: string) => ({
  jsonrpc: "2.0",
  id,
  method: "tools/call",
  params: { name },
});

const tick = () => new Promise((r) => setTimeout(r, 1));

describe("input requests in the legacy era (the shim)", () => {
  test("the layer asks the client itself, then runs the handler again with the answer and the state", async () => {
    const h = await openLegacy([ASK]);
    const call = h.connection.receive(legacyCall(1, "ask"));
    await tick();
    expect(h.sent).toEqual([
      { jsonrpc: "2.0", id: "nimbus-sdk-1", method: "elicitation/create", params: QUESTION.params },
    ]);
    await h.connection.receive({
      jsonrpc: "2.0",
      id: "nimbus-sdk-1",
      result: { action: "accept", content: { ok: true } },
    });
    await call;
    expect(h.sent[1]).toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: {
        content: [
          {
            type: "text",
            text: '[{"confirm":{"action":"accept","content":{"ok":true}}},"state-1"]',
          },
        ],
      },
    });
  });

  test("two questions are both asked and the handler waits for both answers", async () => {
    const two: McpTool = {
      ...ASK,
      name: "two",
      handler: (_a, ctx) =>
        ctx.inputResponses === undefined
          ? inputRequired({ inputRequests: { a: QUESTION, b: QUESTION } })
          : { content: [{ type: "text", text: JSON.stringify(ctx.inputResponses) }] },
    };
    const h = await openLegacy([two]);
    const call = h.connection.receive(legacyCall(1, "two"));
    await tick();
    expect(h.sent.map((m) => m.id)).toEqual(["nimbus-sdk-1", "nimbus-sdk-2"]);
    await h.connection.receive({
      jsonrpc: "2.0",
      id: "nimbus-sdk-2",
      result: { action: "decline" },
    });
    await tick();
    expect(h.sent).toHaveLength(2);
    await h.connection.receive({
      jsonrpc: "2.0",
      id: "nimbus-sdk-1",
      result: { action: "accept", content: { ok: false } },
    });
    await call;
    expect(h.sent[2]).toMatchObject({
      result: {
        content: [
          { text: '{"a":{"action":"accept","content":{"ok":false}},"b":{"action":"decline"}}' },
        ],
      },
    });
  });

  test("an error response, a result that is not an object, and no answer in time each count as a cancel", async () => {
    for (const answer of [
      { error: { code: -32603, message: "boom" } },
      { result: "nope" },
      undefined,
    ]) {
      const h = await openLegacy([ASK], { elicitation: {} }, {}, 10);
      const call = h.connection.receive(legacyCall(1, "ask"));
      await tick();
      if (answer !== undefined) {
        await h.connection.receive({ jsonrpc: "2.0", id: "nimbus-sdk-1", ...answer });
      }
      await call;
      expect(h.sent[1], JSON.stringify(answer)).toMatchObject({
        result: { content: [{ text: '[{"confirm":{"action":"cancel"}},"state-1"]' }] },
      });
      // A late answer after the timeout is dropped, not answered.
      await h.connection.receive({
        jsonrpc: "2.0",
        id: "nimbus-sdk-1",
        result: { action: "accept" },
      });
      expect(h.sent).toHaveLength(2);
    }
  });

  test("a client that declared no elicitation is never sent the request", async () => {
    const h = await openLegacy([ASK], {});
    await h.connection.receive(legacyCall(1, "ask"));
    expect(h.sent).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        result: {
          content: [{ type: "text", text: "This client cannot be asked for input" }],
          isError: true,
        },
      },
    ]);
  });

  test("a handler that keeps asking is stopped after five rounds", async () => {
    let runs = 0;
    const forever: McpTool = {
      ...ASK,
      name: "forever",
      handler: () => {
        runs += 1;
        return inputRequired({ inputRequests: { again: QUESTION } });
      },
    };
    const h = await openLegacy([forever]);
    const call = h.connection.receive(legacyCall(1, "forever"));
    for (let round = 1; round <= 5; round += 1) {
      await tick();
      await h.connection.receive({
        jsonrpc: "2.0",
        id: `nimbus-sdk-${String(round)}`,
        result: { action: "accept" },
      });
    }
    await call;
    expect(runs).toBe(6);
    expect(h.sent.filter((m) => "method" in m)).toHaveLength(5);
    expect(h.sent.at(-1)).toMatchObject({
      result: { content: [{ text: "Too many input requests" }], isError: true },
    });
  });

  test("state alone has nothing to ask a legacy client, and the shim can be turned off", async () => {
    const stateOnly: McpTool = {
      ...ASK,
      name: "state-only",
      handler: () => inputRequired({ requestState: "s" }),
    };
    const h = await openLegacy([stateOnly]);
    await h.connection.receive(legacyCall(1, "state-only"));
    expect(h.sent[0]).toMatchObject({
      result: {
        content: [{ text: "An input request must ask the client something" }],
        isError: true,
      },
    });
    const off = await openLegacy([ASK], { elicitation: {} }, { legacyInputShim: false });
    await off.connection.receive(legacyCall(1, "ask"));
    expect(off.sent).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        result: {
          content: [{ type: "text", text: "This server cannot ask a legacy client for input" }],
          isError: true,
        },
      },
    ]);
  });

  test("cancelling the call drops its pending question, and the call is not answered", async () => {
    const h = await openLegacy([ASK]);
    const call = h.connection.receive(legacyCall(1, "ask"));
    await tick();
    await h.connection.receive({
      jsonrpc: "2.0",
      method: "notifications/cancelled",
      params: { requestId: 1 },
    });
    await call;
    expect(h.sent).toHaveLength(1);
    await h.connection.receive({
      jsonrpc: "2.0",
      id: "nimbus-sdk-1",
      result: { action: "accept" },
    });
    expect(h.sent).toHaveLength(1);
  });

  test("a handler that asks again after its call was cancelled sends the client nothing more", async () => {
    let runs = 0;
    const again: McpTool = {
      name: "again",
      description: "Always asks",
      inputSchema: { type: "object" },
      handler: () => {
        runs += 1;
        return inputRequired({ inputRequests: { confirm: QUESTION } });
      },
    };
    const h = await openLegacy([again]);
    const call = h.connection.receive(legacyCall(1, "again"));
    for (let i = 0; i < 50 && h.sent.length === 0; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    expect(h.sent).toHaveLength(1);
    await h.connection.receive({
      jsonrpc: "2.0",
      method: "notifications/cancelled",
      params: { requestId: 1 },
    });
    await call;
    // The handler ran again with the cancel, asked again, and that question was never sent.
    expect(runs).toBe(2);
    expect(h.sent).toHaveLength(1);
  });

  test("each made-up cancel is its own object: a handler that changes one changes no other", async () => {
    const seen: unknown[] = [];
    const mutator: McpTool = {
      name: "mutate",
      description: "Changes the answer it was given",
      inputSchema: { type: "object" },
      handler: (_args, ctx) => {
        if (ctx.inputResponses === undefined) {
          return inputRequired({ inputRequests: { confirm: QUESTION } });
        }
        const answer = ctx.inputResponses["confirm"] as McpJsonObject;
        seen.push(answer["action"]);
        answer["action"] = "decline";
        return { content: [] };
      },
    };
    const h = await openLegacy([mutator], { elicitation: {} }, {}, 1);
    await h.connection.receive(legacyCall(1, "mutate"));
    await h.connection.receive(legacyCall(2, "mutate"));
    expect(seen).toEqual(["cancel", "cancel"]);
  });

  test("closing the connection releases a waiting call, and other requests are served while one waits", async () => {
    const h = await openLegacy([ASK]);
    const call = h.connection.receive(legacyCall(1, "ask"));
    await tick();
    await h.connection.receive({ jsonrpc: "2.0", id: 2, method: "ping" });
    expect(h.sent[1]).toEqual({ jsonrpc: "2.0", id: 2, result: {} });
    h.connection.close();
    await call;
    expect(h.sent).toHaveLength(2);
  });

  test("the modern era never sends the client a request", async () => {
    const h = harness([ASK]);
    await h.connection.receive(modernCall(1, "ask"));
    expect(h.sent.some((m) => "method" in m)).toBe(false);
  });
});
