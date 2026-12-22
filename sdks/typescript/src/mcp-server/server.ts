/**
 * `createMcpServer`: a tool registry plus a connection router that serves two MCP protocol eras
 * (`docs/spec/mcp-server/v1/mcp-server.md`).
 *
 * The router is transport-neutral: a connection takes parsed JSON-RPC messages and hands back the
 * messages to send. `serveStdio` (`./stdio.js`) is the stdio binding around it.
 *
 * @moduleStability experimental
 */

import type { McpImplementation } from "./protocol.js";
import type { McpServer, McpServerOptions } from "./server/options.js";
import { createToolRegistry } from "./server/registry.js";
import { openConnection } from "./server/router.js";

export type {
  McpConnection,
  McpConnectOptions,
  McpServer,
  McpServerOptions,
} from "./server/options.js";
export {
  type McpContentBlock,
  type McpTool,
  type McpToolContext,
  McpToolError,
  type McpToolResult,
  type McpToolsContext,
} from "./server/tool.js";

export function createMcpServer(options: McpServerOptions): McpServer {
  const info: McpImplementation =
    options.title === undefined
      ? { name: options.name, version: options.version }
      : { name: options.name, version: options.version, title: options.title };
  const registry = createToolRegistry(options);
  const toolsCache = options.toolsCache ?? { ttlMs: 0, cacheScope: "private" as const };
  const server = { info, options, registry, toolsCache };

  return {
    info,
    tool: registry.tool,
    removeTool: registry.removeTool,
    connect: (send, connectOptions = {}) => openConnection(server, send, connectOptions),
  };
}
