import { describe, expect, test } from "bun:test";
import {
  ECHO,
  errorOf,
  harness,
  INFO,
  INITIALIZE,
  legacy,
  meta,
  modern,
  resultOf,
} from "../test-support/mcp-harness.js";
import {
  createMcpServer,
  type McpToolContext,
  META_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
} from "./index.js";

describe("the era latch", () => {
  test("initialize with no modern _meta opens a legacy connection", async () => {
    const h = harness();
    await h.connection.receive(INITIALIZE);
    expect(h.connection.era).toBe("legacy");
    expect(h.sent).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2025-11-25",
          capabilities: { tools: {} },
          serverInfo: INFO,
        },
      },
    ]);
  });

  test("a request carrying the modern protocol version opens a modern connection", async () => {
    const h = harness();
    await h.connection.receive(modern(1, "tools/list"));
    expect(h.connection.era).toBe("modern");
  });

  test("every other opener latches modern, even one that is refused, and a later initialize is method-not-found", async () => {
    const openers: Array<[unknown, number]> = [
      [legacy(1, "tools/list"), -32602],
      [legacy(1, "ping"), -32602],
      [{ jsonrpc: "2.0", id: 1, method: "initialize", params: { _meta: meta() } }, -32601],
      [
        {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: { _meta: meta({ [META_PROTOCOL_VERSION]: "1900-01-01" }) },
        },
        -32022,
      ],
    ];
    for (const [opener, code] of openers) {
      const h = harness();
      await h.connection.receive(opener);
      expect(errorOf(h.sent[0])?.code, JSON.stringify(opener)).toBe(code);
      expect(h.connection.era).toBe("modern");
      await h.connection.receive({ ...INITIALIZE, id: 2 });
      expect(errorOf(h.sent[1])).toEqual({ code: -32601, message: "Method not found: initialize" });
      expect(h.connection.era).toBe("modern");
    }
  });

  test("the latch is decided before receive first yields, so unawaited messages cannot race it", () => {
    const h = harness();
    void h.connection.receive(INITIALIZE);
    expect(h.connection.era).toBe("legacy");
    const g = harness();
    void g.connection.receive(modern(1, "tools/list"));
    expect(g.connection.era).toBe("modern");
  });

  test("notifications and responses never decide the era", async () => {
    const h = harness();
    await h.connection.receive({ jsonrpc: "2.0", method: "notifications/initialized" });
    await h.connection.receive({ jsonrpc: "2.0", id: 7, result: {} });
    await h.connection.receive({
      jsonrpc: "2.0",
      method: "notifications/cancelled",
      params: { requestId: 1 },
    });
    expect(h.connection.era).toBeUndefined();
    expect(h.sent).toEqual([]);
  });

  test("legacy: reject answers an opening initialize with the supported version and latches modern", async () => {
    const h = harness({}, { legacy: "reject" });
    await h.connection.receive(INITIALIZE);
    expect(h.sent[0]).toEqual({
      jsonrpc: "2.0",
      id: 1,
      error: {
        code: -32022,
        message: "Unsupported protocol version",
        data: { supported: [MODERN_PROTOCOL_VERSION], requested: "2025-11-25" },
      },
    });
    expect(h.connection.era).toBe("modern");
    await h.connection.receive({ ...INITIALIZE, id: 2 });
    expect(errorOf(h.sent[1])?.code).toBe(-32601);
    await h.connection.receive(modern(3, "tools/list"));
    expect(resultOf(h.sent[2])).toBeDefined();
  });

  test("legacy: reject names an empty requested version when the opening initialize sends none", async () => {
    for (const params of [undefined, {}, { protocolVersion: 2025 }]) {
      const h = harness({}, { legacy: "reject" });
      await h.connection.receive(legacy(1, "initialize", params));
      expect(errorOf(h.sent[0])).toEqual({
        code: -32022,
        message: "Unsupported protocol version",
        data: { supported: [MODERN_PROTOCOL_VERSION], requested: "" },
      });
    }
  });

  test("legacy: a client that initialized with no clientInfo is unnamed in a call", async () => {
    const seen: McpToolContext[] = [];
    const h = harness();
    h.server.tool({
      ...ECHO,
      handler: (_args, ctx) => {
        seen.push(ctx);
        return { content: [] };
      },
    });
    await h.connection.receive(legacy(1, "initialize", { protocolVersion: "2025-11-25" }));
    await h.connection.receive(legacy(2, "tools/call", { name: "echo" }));
    expect(seen).toHaveLength(1);
    expect(seen[0]?.era).toBe("legacy");
    expect(seen[0] !== undefined && "clientInfo" in seen[0]).toBe(false);
    expect(seen[0]?.clientCapabilities).toEqual({});
  });

  test("modern _meta on a legacy connection is ignored: the connection stays legacy", async () => {
    const h = harness();
    h.server.tool(ECHO);
    await h.connection.receive(INITIALIZE);
    await h.connection.receive(modern(2, "tools/list"));
    expect(resultOf(h.sent[1])).toEqual({
      tools: [
        {
          name: "echo",
          title: "Echo",
          description: "Returns its input",
          inputSchema: ECHO.inputSchema,
          annotations: { readOnlyHint: true },
        },
      ],
    });
    await h.connection.receive(modern(3, "server/discover"));
    expect(errorOf(h.sent[2])?.code).toBe(-32601);
  });
});

describe("messages that are not requests", () => {
  test("a non-object, a batch array and a message with neither method nor id are invalid requests", async () => {
    for (const bad of [null, 7, "text", [modern(1, "tools/list")], {}, { jsonrpc: "2.0" }]) {
      const h = harness();
      await h.connection.receive(bad);
      expect(h.sent, JSON.stringify(bad)).toEqual([
        { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } },
      ]);
    }
  });

  test("an id that is not a string or a finite number is an invalid request", async () => {
    for (const id of [null, {}, [1], true, Number.NaN]) {
      const h = harness();
      await h.connection.receive({ jsonrpc: "2.0", id, method: "tools/list" });
      expect(errorOf(h.sent[0])?.code).toBe(-32600);
      expect(h.connection.era).toBeUndefined();
    }
  });

  test("a response is never answered, whatever its id", async () => {
    const h = harness();
    await h.connection.receive(INITIALIZE);
    await h.connection.receive({
      jsonrpc: "2.0",
      id: "nimbus-sdk-1",
      result: { action: "accept" },
    });
    await h.connection.receive({ jsonrpc: "2.0", id: 99, error: { code: -1, message: "late" } });
    expect(h.sent).toHaveLength(1);
  });

  test("a notification is never answered", async () => {
    const h = harness();
    await h.connection.receive(INITIALIZE);
    await h.connection.receive({ jsonrpc: "2.0", method: "notifications/initialized" });
    await h.connection.receive({ jsonrpc: "2.0", method: "tools/list" });
    await h.connection.receive({ jsonrpc: "2.0", method: "notifications/cancelled", params: 5 });
    await h.connection.receive({
      jsonrpc: "2.0",
      method: "notifications/cancelled",
      params: { requestId: {} },
    });
    expect(h.sent).toHaveLength(1);
  });
});

describe("the tool registry", () => {
  test("a duplicate name throws; a removed tool is gone; a server built with `tools` refuses server.tool", () => {
    const server = createMcpServer(INFO);
    server.tool(ECHO);
    expect(() => server.tool(ECHO)).toThrow("Tool already registered: echo");
    expect(server.removeTool("echo")).toBe(true);
    expect(server.removeTool("echo")).toBe(false);
    server.tool(ECHO);
    const dynamic = createMcpServer({ ...INFO, tools: () => [] });
    expect(() => dynamic.tool(ECHO)).toThrow("takes its tools from the `tools` option");
    expect(server.info).toEqual(INFO);
  });

  test("a tool with no title or annotations lists without them", async () => {
    const h = harness();
    h.server.tool({
      name: "bare",
      description: "d",
      inputSchema: { type: "object" },
      handler: () => ({ content: [] }),
    });
    await h.connection.receive(modern(1, "tools/list"));
    expect(resultOf(h.sent[0])).toMatchObject({
      tools: [{ name: "bare", description: "d", inputSchema: { type: "object" } }],
    });
    expect(JSON.stringify(h.sent[0])).not.toContain("annotations");
    expect(JSON.stringify(h.sent[0])).not.toContain("title");
  });
});
