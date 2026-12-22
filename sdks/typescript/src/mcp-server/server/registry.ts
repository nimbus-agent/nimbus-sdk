/**
 * The tool set of a server: registered one by one, or read from the `tools` option at every ask.
 *
 * @moduleStability experimental
 */

import type { McpServerOptions } from "./options.js";
import type { McpTool, McpToolContext, McpToolsContext } from "./tool.js";

/** What is known of the client behind one request: a tool context without its signal. */
export type ClientFacts = Omit<McpToolContext, "signal" | "inputResponses" | "requestState">;

export interface ToolRegistry {
  tool(definition: McpTool): void;
  removeTool(name: string): boolean;
  /** The tools that answer one request. */
  currentTools(
    purpose: McpToolsContext["purpose"],
    client: ClientFacts,
  ): Promise<readonly McpTool[]>;
}

/** `options.tools` is read at every ask, and called on the options object it came with. */
export function createToolRegistry(options: McpServerOptions): ToolRegistry {
  const registered = new Map<string, McpTool>();

  async function currentTools(
    purpose: McpToolsContext["purpose"],
    client: ClientFacts,
  ): Promise<readonly McpTool[]> {
    if (options.tools === undefined) return [...registered.values()];
    return await options.tools({
      purpose,
      era: client.era,
      protocolVersion: client.protocolVersion,
      clientCapabilities: client.clientCapabilities,
      ...(client.clientInfo === undefined ? {} : { clientInfo: client.clientInfo }),
    });
  }

  return {
    currentTools,
    tool: (definition) => {
      if (options.tools !== undefined) {
        throw new TypeError("This server takes its tools from the `tools` option");
      }
      if (registered.has(definition.name)) {
        throw new TypeError(`Tool already registered: ${definition.name}`);
      }
      registered.set(definition.name, definition);
    },
    removeTool: (name) => registered.delete(name),
  };
}
