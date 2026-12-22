/** A server whose tool asks for input, and the calls that drive it in both eras. */

import {
  createMcpServer,
  inputRequired,
  type McpJsonObject,
  type McpOutgoingMessage,
  type McpServerOptions,
  type McpTool,
  META_CLIENT_CAPABILITIES,
  META_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
} from "../mcp-server/index.js";

export const INFO = { name: "input-test", version: "1" };
export const SCHEMA = { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] };
export const QUESTION = inputRequired.elicit({ message: "Proceed?", requestedSchema: SCHEMA });

/** Asks once, then reports what came back. */
export const ASK: McpTool = {
  name: "ask",
  description: "Asks the client to confirm",
  inputSchema: { type: "object" },
  handler: (_args, ctx) =>
    ctx.inputResponses === undefined
      ? inputRequired({ inputRequests: { confirm: QUESTION }, requestState: "state-1" })
      : {
          content: [
            { type: "text", text: JSON.stringify([ctx.inputResponses, ctx.requestState ?? null]) },
          ],
        },
};

export function harness(
  tools: McpTool[],
  options: Partial<McpServerOptions> = {},
  timeoutMs?: number,
) {
  const server = createMcpServer({ ...INFO, ...options });
  for (const t of tools) server.tool(t);
  const sent: McpOutgoingMessage[] = [];
  const connection = server.connect(
    (m) => sent.push(m),
    timeoutMs === undefined ? {} : { legacyInputTimeoutMs: timeoutMs },
  );
  return { sent, connection };
}

const FORM_ELICITATION: McpJsonObject = { elicitation: { form: {} } };

export function modernCall(
  id: number,
  name: string,
  extra: McpJsonObject = {},
  capabilities: McpJsonObject = FORM_ELICITATION,
) {
  return {
    jsonrpc: "2.0",
    id,
    method: "tools/call",
    params: {
      name,
      ...extra,
      _meta: {
        [META_PROTOCOL_VERSION]: MODERN_PROTOCOL_VERSION,
        [META_CLIENT_CAPABILITIES]: capabilities,
      },
    },
  };
}
