/** A server with its connection and what it sends, and the messages of both eras. */

import {
  createMcpServer,
  type McpConnectOptions,
  type McpOutgoingMessage,
  type McpServerOptions,
  type McpTool,
  META_CLIENT_CAPABILITIES,
  META_CLIENT_INFO,
  META_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
} from "../mcp-server/index.js";

export const INFO = { name: "test-server", version: "1.2.3" };

export const ECHO: McpTool = {
  name: "echo",
  title: "Echo",
  description: "Returns its input",
  inputSchema: { type: "object", properties: { text: { type: "string" } } },
  annotations: { readOnlyHint: true },
  handler: (args) => ({ content: [{ type: "text", text: JSON.stringify(args) }] }),
};

export function harness(options: Partial<McpServerOptions> = {}, connect: McpConnectOptions = {}) {
  const server = createMcpServer({ ...INFO, ...options });
  const sent: McpOutgoingMessage[] = [];
  const connection = server.connect((m) => sent.push(m), connect);
  return { server, sent, connection };
}

export function meta(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    [META_PROTOCOL_VERSION]: MODERN_PROTOCOL_VERSION,
    [META_CLIENT_CAPABILITIES]: {},
    [META_CLIENT_INFO]: { name: "client", version: "9" },
    ...over,
  };
}

export function modern(id: number | string, method: string, params: Record<string, unknown> = {}) {
  return { jsonrpc: "2.0", id, method, params: { ...params, _meta: meta() } };
}

export function legacy(id: number | string, method: string, params?: Record<string, unknown>) {
  return params === undefined
    ? { jsonrpc: "2.0", id, method }
    : { jsonrpc: "2.0", id, method, params };
}

export const INITIALIZE = legacy(1, "initialize", {
  protocolVersion: "2025-11-25",
  capabilities: { elicitation: {} },
  clientInfo: { name: "old-client", version: "0.1" },
});

export function errorOf(m: McpOutgoingMessage | undefined) {
  return m !== undefined && "error" in m ? m.error : undefined;
}

export function resultOf(m: McpOutgoingMessage | undefined) {
  return m !== undefined && "result" in m ? m.result : undefined;
}
