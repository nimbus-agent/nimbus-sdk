/** Each era on its own: the modern requests and the legacy handshake. */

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
} from "../../test-support/mcp-harness.js";
import {
  LEGACY_PROTOCOL_VERSIONS,
  type McpToolContext,
  META_CLIENT_CAPABILITIES,
  META_CLIENT_INFO,
  META_PROTOCOL_VERSION,
  META_SERVER_INFO,
  MODERN_PROTOCOL_VERSION,
} from "../index.js";

const SERVER_META = { [META_SERVER_INFO]: INFO };

describe("the modern era", () => {
  test("server/discover lists the one version a per-request _meta can name", async () => {
    const h = harness({ instructions: "be kind" });
    await h.connection.receive(modern("d", "server/discover"));
    expect(h.sent).toEqual([
      {
        jsonrpc: "2.0",
        id: "d",
        result: {
          resultType: "complete",
          supportedVersions: ["2026-07-28"],
          capabilities: { tools: {} },
          instructions: "be kind",
          ttlMs: 3_600_000,
          cacheScope: "public",
          _meta: SERVER_META,
        },
      },
    ]);
  });

  test("tools/list carries resultType, the cache fields and the server's identity", async () => {
    const h = harness();
    h.server.tool(ECHO);
    await h.connection.receive(modern(1, "tools/list", { cursor: "ignored" }));
    expect(resultOf(h.sent[0])).toEqual({
      resultType: "complete",
      tools: [
        {
          name: "echo",
          title: "Echo",
          description: "Returns its input",
          inputSchema: ECHO.inputSchema,
          annotations: { readOnlyHint: true },
        },
      ],
      ttlMs: 0,
      cacheScope: "private",
      _meta: SERVER_META,
    });
    const cached = harness({ toolsCache: { ttlMs: 5000, cacheScope: "public" } });
    await cached.connection.receive(modern(1, "tools/list"));
    expect(resultOf(cached.sent[0])).toMatchObject({ ttlMs: 5000, cacheScope: "public" });
  });

  test("each request is validated on its own: version, capabilities, then the version's value", async () => {
    const h = harness();
    await h.connection.receive(modern(1, "tools/list"));
    const cases: Array<[Record<string, unknown> | undefined, number, string]> = [
      [undefined, -32602, "Missing protocol version"],
      [{}, -32602, "Missing protocol version"],
      [{ _meta: 5 }, -32602, "Missing protocol version"],
      [
        { _meta: { [META_PROTOCOL_VERSION]: 20260728, [META_CLIENT_CAPABILITIES]: {} } },
        -32602,
        "The protocol version must be a string",
      ],
      [
        { _meta: { [META_PROTOCOL_VERSION]: MODERN_PROTOCOL_VERSION } },
        -32602,
        "Missing client capabilities",
      ],
      [
        {
          _meta: {
            [META_PROTOCOL_VERSION]: MODERN_PROTOCOL_VERSION,
            [META_CLIENT_CAPABILITIES]: [],
          },
        },
        -32602,
        "Missing client capabilities",
      ],
    ];
    for (const [params, code, message] of cases) {
      h.sent.length = 0;
      await h.connection.receive(
        params === undefined ? legacy(2, "tools/list") : legacy(2, "tools/list", params),
      );
      expect(errorOf(h.sent[0]), JSON.stringify(params)).toEqual({ code, message });
    }
  });

  test("an unsupported version is -32022 with every supported version and the one requested", async () => {
    const h = harness();
    await h.connection.receive({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: { _meta: meta({ [META_PROTOCOL_VERSION]: "2025-11-25" }) },
    });
    expect(errorOf(h.sent[0])).toEqual({
      code: -32022,
      message: "Unsupported protocol version",
      data: { supported: ["2026-07-28", ...LEGACY_PROTOCOL_VERSIONS], requested: "2025-11-25" },
    });
  });

  test("ping, logging/setLevel and any unknown method are method-not-found", async () => {
    const h = harness();
    for (const [i, method] of [
      "ping",
      "logging/setLevel",
      "resources/list",
      "subscriptions/listen",
    ].entries()) {
      await h.connection.receive(modern(i, method));
      expect(errorOf(h.sent[i])).toEqual({ code: -32601, message: `Method not found: ${method}` });
    }
  });

  test("a tool call is told the era, the version, the client and its capabilities, per request", async () => {
    let seen: McpToolContext | undefined;
    const h = harness();
    h.server.tool({
      ...ECHO,
      handler: (_a, ctx) => {
        seen = ctx;
        return { content: [], structuredContent: { ok: true } };
      },
    });
    await h.connection.receive({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "echo",
        arguments: { text: "hi" },
        _meta: meta({ [META_CLIENT_CAPABILITIES]: { elicitation: { form: {} } } }),
      },
    });
    expect(seen).toMatchObject({
      era: "modern",
      protocolVersion: "2026-07-28",
      clientInfo: { name: "client", version: "9" },
      clientCapabilities: { elicitation: { form: {} } },
    });
    expect(seen?.signal.aborted).toBe(false);
    expect(resultOf(h.sent[0])).toEqual({
      resultType: "complete",
      content: [],
      structuredContent: { ok: true },
      _meta: SERVER_META,
    });
  });

  test("a client that sends no clientInfo, or a malformed one, is simply unnamed", async () => {
    const seen: Array<McpToolContext["clientInfo"]> = [];
    const h = harness();
    h.server.tool({
      ...ECHO,
      handler: (_a, ctx) => {
        seen.push(ctx.clientInfo);
        return { content: [] };
      },
    });
    for (const info of [
      undefined,
      "x",
      { name: "only-name" },
      { name: "n", version: "1", title: "T" },
    ]) {
      const m = meta();
      if (info === undefined) delete m[META_CLIENT_INFO];
      else m[META_CLIENT_INFO] = info;
      await h.connection.receive({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "echo", _meta: m },
      });
    }
    expect(seen).toEqual([
      undefined,
      undefined,
      undefined,
      { name: "n", version: "1", title: "T" },
    ]);
  });
});

describe("the legacy era", () => {
  test("initialize answers the requested version when it is a legacy one, else the newest legacy one, never 2026-07-28", async () => {
    for (const [requested, answered] of [
      ["2025-11-25", "2025-11-25"],
      ["2025-06-18", "2025-06-18"],
      ["2024-11-05", "2024-11-05"],
      ["2026-07-28", "2025-11-25"],
      ["1999-01-01", "2025-11-25"],
    ] as const) {
      const h = harness({ title: "T", instructions: "i" });
      await h.connection.receive(
        legacy(1, "initialize", { protocolVersion: requested, capabilities: {} }),
      );
      expect(resultOf(h.sent[0])).toEqual({
        protocolVersion: answered,
        capabilities: { tools: {} },
        serverInfo: { ...INFO, title: "T" },
        instructions: "i",
      });
    }
  });

  test("initialize with no protocol version is invalid params, and the connection is legacy all the same", async () => {
    const h = harness();
    await h.connection.receive(legacy(1, "initialize", {}));
    expect(errorOf(h.sent[0])?.code).toBe(-32602);
    await h.connection.receive(legacy(2, "initialize"));
    expect(errorOf(h.sent[1])?.code).toBe(-32602);
    expect(h.connection.era).toBe("legacy");
    // No handshake has succeeded, so a call has no client to describe: it is not served.
    await h.connection.receive(legacy(3, "tools/call", { name: "echo" }));
    expect(errorOf(h.sent[2])?.code).toBe(-32601);
  });

  test("ping is answered, results carry no modern envelope, and a second initialize replaces the client", async () => {
    const seen: McpToolContext[] = [];
    const h = harness();
    h.server.tool({
      ...ECHO,
      handler: (_a, ctx) => {
        seen.push(ctx);
        return { content: [{ type: "text", text: "ok" }] };
      },
    });
    await h.connection.receive(INITIALIZE);
    await h.connection.receive(legacy(2, "ping"));
    expect(h.sent[1]).toEqual({ jsonrpc: "2.0", id: 2, result: {} });
    await h.connection.receive(legacy(3, "tools/call", { name: "echo" }));
    expect(h.sent[2]).toEqual({
      jsonrpc: "2.0",
      id: 3,
      result: { content: [{ type: "text", text: "ok" }] },
    });
    await h.connection.receive(legacy(4, "initialize", { protocolVersion: "2025-06-18" }));
    await h.connection.receive(legacy(5, "tools/call", { name: "echo" }));
    expect(
      seen.map((c) => [c.era, c.protocolVersion, c.clientInfo?.name, c.clientCapabilities]),
    ).toEqual([
      ["legacy", "2025-11-25", "old-client", { elicitation: {} }],
      ["legacy", "2025-06-18", undefined, {}],
    ]);
    await h.connection.receive(legacy(6, "logging/setLevel", { level: "debug" }));
    expect(errorOf(h.sent[5])?.code).toBe(-32601);
  });
});
