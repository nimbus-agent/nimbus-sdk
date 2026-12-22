/** Calling and listing tools, in both eras and from a tool set that depends on who is asking. */

import { describe, expect, test } from "bun:test";
import {
  ECHO,
  errorOf,
  harness,
  INFO,
  INITIALIZE,
  legacy,
  modern,
  resultOf,
} from "../../test-support/mcp-harness.js";
import {
  createMcpServer,
  type McpJsonObject,
  type McpOutgoingMessage,
  type McpServerOptions,
  type McpTool,
  McpToolError,
  type McpToolsContext,
  META_CLIENT_CAPABILITIES,
  META_CLIENT_INFO,
  META_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
} from "../index.js";

describe("tools, in both eras", () => {
  const eras: Array<
    ["modern" | "legacy", (id: number, method: string, params?: Record<string, unknown>) => unknown]
  > = [
    ["modern", (id, method, params) => modern(id, method, params)],
    ["legacy", (id, method, params) => legacy(id, method, params)],
  ];

  async function open(era: "modern" | "legacy", options: Partial<McpServerOptions> = {}) {
    const h = harness(options);
    if (era === "legacy") {
      await h.connection.receive(INITIALIZE);
      h.sent.length = 0;
    }
    return h;
  }

  /** The result with the modern envelope removed, so the two eras can be compared. */
  function bare(m: McpOutgoingMessage | undefined) {
    const r = { ...(resultOf(m) ?? {}) };
    for (const k of ["resultType", "_meta", "ttlMs", "cacheScope"]) delete r[k];
    return r;
  }

  test.each(eras)(
    "%s: a call returns the handler's content; arguments default to an empty object",
    async (era, req) => {
      const h = await open(era);
      h.server.tool(ECHO);
      await h.connection.receive(req(1, "tools/call", { name: "echo", arguments: { text: "hi" } }));
      await h.connection.receive(req(2, "tools/call", { name: "echo" }));
      expect(bare(h.sent[0])).toEqual({ content: [{ type: "text", text: '{"text":"hi"}' }] });
      expect(bare(h.sent[1])).toEqual({ content: [{ type: "text", text: "{}" }] });
    },
  );

  test.each(eras)("%s: a missing name and an unknown tool are invalid params", async (era, req) => {
    const h = await open(era);
    await h.connection.receive(req(1, "tools/call", {}));
    await h.connection.receive(req(2, "tools/call", { name: "nope" }));
    expect(errorOf(h.sent[0])).toEqual({ code: -32602, message: "tools/call needs a tool name" });
    expect(errorOf(h.sent[1])).toEqual({ code: -32602, message: "Unknown tool: nope" });
  });

  test.each(eras)(
    "%s: McpToolError shows its message; any other throw and a malformed result show the fixed text",
    async (era, req) => {
      const h = await open(era);
      h.server.tool({
        ...ECHO,
        name: "chosen",
        handler: () => {
          throw new McpToolError("The file is locked");
        },
      });
      h.server.tool({
        ...ECHO,
        name: "secret",
        handler: () => {
          throw new Error("ENOENT /home/alice/.ssh/id_rsa");
        },
      });
      h.server.tool({ ...ECHO, name: "rejects", handler: () => Promise.reject("a string") });
      h.server.tool({ ...ECHO, name: "malformed", handler: () => ({ nothing: true }) as never });
      h.server.tool({
        ...ECHO,
        name: "flagged",
        handler: () => ({ content: [{ type: "text", text: "no" }], isError: true }),
      });
      for (const [i, name] of ["chosen", "secret", "rejects", "malformed", "flagged"].entries()) {
        await h.connection.receive(req(i, "tools/call", { name }));
      }
      const failed = { content: [{ type: "text", text: "Tool failed" }], isError: true };
      expect(h.sent.map(bare)).toEqual([
        { content: [{ type: "text", text: "The file is locked" }], isError: true },
        failed,
        failed,
        failed,
        { content: [{ type: "text", text: "no" }], isError: true },
      ]);
      expect(JSON.stringify(h.sent)).not.toContain("id_rsa");
    },
  );

  test.each(eras)(
    "%s: a cancelled call is aborted and gets no response; other ids are untouched",
    async (era, req) => {
      const h = await open(era);
      let aborted = false;
      h.server.tool({
        ...ECHO,
        name: "slow",
        handler: (_a, ctx) =>
          new Promise((resolve) => {
            ctx.signal.addEventListener("abort", () => {
              aborted = true;
              resolve({ content: [] });
            });
          }),
      });
      const call = h.connection.receive(req(7, "tools/call", { name: "slow" }));
      await Promise.resolve();
      await h.connection.receive({
        jsonrpc: "2.0",
        method: "notifications/cancelled",
        params: { requestId: "7" },
      });
      expect(aborted).toBe(false);
      await h.connection.receive({
        jsonrpc: "2.0",
        method: "notifications/cancelled",
        params: { requestId: 7 },
      });
      await call;
      expect(aborted).toBe(true);
      expect(h.sent).toEqual([]);
    },
  );

  test.each(eras)(
    "%s: a cancel that arrives right behind its request, before the handler has started, still cancels it",
    async (era, req) => {
      const h = await open(era);
      let ran = false;
      h.server.tool({
        ...ECHO,
        name: "never",
        handler: () => {
          ran = true;
          return { content: [] };
        },
      });
      // Nothing is awaited between the two: on stdio both can arrive in one read.
      const call = h.connection.receive(req(7, "tools/call", { name: "never" }));
      const cancel = h.connection.receive({
        jsonrpc: "2.0",
        method: "notifications/cancelled",
        params: { requestId: 7 },
      });
      await Promise.all([call, cancel]);
      expect(ran).toBe(false);
      expect(h.sent).toEqual([]);
      // The id is free again: the same id can be called and answered afterwards.
      await h.connection.receive(req(7, "tools/call", { name: "never" }));
      expect(ran).toBe(true);
      expect(h.sent).toHaveLength(1);
    },
  );

  test.each(eras)(
    "%s: close aborts running calls and nothing is sent afterwards",
    async (era, req) => {
      const h = await open(era);
      h.server.tool({
        ...ECHO,
        name: "slow",
        handler: (_a, ctx) =>
          new Promise((resolve) => {
            ctx.signal.addEventListener("abort", () => resolve({ content: [] }));
          }),
      });
      const call = h.connection.receive(req(1, "tools/call", { name: "slow" }));
      await Promise.resolve();
      h.connection.close();
      await call;
      await h.connection.receive(req(2, "tools/list"));
      expect(h.sent).toEqual([]);
    },
  );

  test.each(eras)(
    "%s: a tool set from a function is awaited at every list and call, and a rejection is an internal error",
    async (era, req) => {
      let tools: McpTool[] = [ECHO];
      let fail = false;
      const h = await open(era, {
        tools: async () => {
          if (fail) throw new Error("gateway down: /secret/path");
          return tools;
        },
      });
      await h.connection.receive(req(1, "tools/list"));
      expect(bare(h.sent[0])["tools"] as unknown[]).toHaveLength(1);
      tools = [];
      await h.connection.receive(req(2, "tools/list"));
      expect(bare(h.sent[1])).toEqual({ tools: [] });
      await h.connection.receive(req(3, "tools/call", { name: "echo" }));
      expect(errorOf(h.sent[2])?.code).toBe(-32602);
      fail = true;
      await h.connection.receive(req(4, "tools/list"));
      await h.connection.receive(req(5, "tools/call", { name: "echo" }));
      expect(errorOf(h.sent[3])).toEqual({ code: -32603, message: "The tool list is unavailable" });
      expect(errorOf(h.sent[4])).toEqual({ code: -32603, message: "The tool list is unavailable" });
    },
  );
});

describe("a tool set that depends on who is asking", () => {
  const WRITE: McpTool = { ...ECHO, name: "write", description: "Writes" };
  const canAsk = (ctx: McpToolsContext): boolean => "elicitation" in ctx.clientCapabilities;

  test("modern: each request is answered for its own capabilities, and call and list are told apart", async () => {
    const seen: McpToolsContext[] = [];
    const h = harness({
      tools: (ctx) => {
        seen.push(ctx);
        // Listed only to a client that can be asked; callable by anyone.
        return ctx.purpose === "call" || canAsk(ctx) ? [ECHO, WRITE] : [ECHO];
      },
    });
    const meta = (capabilities: McpJsonObject, name?: string) => ({
      _meta: {
        [META_PROTOCOL_VERSION]: MODERN_PROTOCOL_VERSION,
        [META_CLIENT_CAPABILITIES]: capabilities,
        ...(name === undefined ? {} : { [META_CLIENT_INFO]: { name, version: "1" } }),
      },
    });
    const send = (id: number, method: string, params: McpJsonObject) =>
      h.connection.receive({ jsonrpc: "2.0", id, method, params });
    await send(1, "tools/list", meta({}));
    await send(2, "tools/list", meta({ elicitation: {} }, "asker"));
    await send(3, "tools/call", { name: "write", ...meta({}) });
    const names = (m: McpOutgoingMessage | undefined) =>
      ((resultOf(m)?.["tools"] ?? []) as Array<{ name: string }>).map((t) => t.name);
    expect(names(h.sent[0])).toEqual(["echo"]);
    expect(names(h.sent[1])).toEqual(["echo", "write"]);
    // Unlisted to this client, and still callable: the handler ran.
    expect(resultOf(h.sent[2])).toBeDefined();
    expect(resultOf(h.sent[2])?.["isError"]).toBeUndefined();
    expect(seen).toEqual([
      {
        purpose: "list",
        era: "modern",
        protocolVersion: MODERN_PROTOCOL_VERSION,
        clientCapabilities: {},
      },
      {
        purpose: "list",
        era: "modern",
        protocolVersion: MODERN_PROTOCOL_VERSION,
        clientCapabilities: { elicitation: {} },
        clientInfo: { name: "asker", version: "1" },
      },
      {
        purpose: "call",
        era: "modern",
        protocolVersion: MODERN_PROTOCOL_VERSION,
        clientCapabilities: {},
      },
    ]);
  });

  test("a tool returned for neither purpose is unknown", async () => {
    const h = harness({ tools: () => [ECHO] });
    await h.connection.receive(modern(1, "tools/call", { name: "write" }));
    expect(errorOf(h.sent[0])?.code).toBe(-32602);
  });

  test("legacy: the facts come from initialize, for the list and for the call", async () => {
    const seen: McpToolsContext[] = [];
    const server = createMcpServer({
      ...INFO,
      tools: (ctx) => {
        seen.push(ctx);
        return canAsk(ctx) ? [ECHO, WRITE] : [ECHO];
      },
    });
    const sent: McpOutgoingMessage[] = [];
    const connection = server.connect((m) => sent.push(m));
    const send = (id: number, method: string, params?: McpJsonObject) =>
      connection.receive({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) });
    await send(2, "initialize", {
      protocolVersion: "2025-06-18",
      capabilities: { elicitation: {} },
      clientInfo: { name: "old", version: "1" },
    });
    await send(3, "tools/list");
    await send(4, "tools/call", { name: "write" });
    const names = (m: McpOutgoingMessage | undefined) =>
      ((resultOf(m)?.["tools"] ?? []) as Array<{ name: string }>).map((t) => t.name);
    expect(names(sent[1])).toEqual(["echo", "write"]);
    expect(resultOf(sent[2])).toBeDefined();
    expect(resultOf(sent[2])?.["isError"]).toBeUndefined();
    const after = {
      era: "legacy" as const,
      protocolVersion: "2025-06-18",
      clientCapabilities: { elicitation: {} },
      clientInfo: { name: "old", version: "1" },
    };
    expect(seen).toEqual([
      { purpose: "list", ...after },
      { purpose: "call", ...after },
    ]);
  });
});
