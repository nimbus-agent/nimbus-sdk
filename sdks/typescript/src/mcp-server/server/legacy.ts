/**
 * Request routing in the legacy era: the `initialize` handshake and the methods after it.
 *
 * @moduleStability experimental
 */

import {
  isMcpJsonObject,
  LEGACY_PROTOCOL_VERSIONS,
  MCP_ERROR_CODES,
  type McpJsonObject,
  type McpRequestId,
} from "../protocol.js";
import { asImplementation, type ConnectionState, type Session } from "./connection.js";
import type { ClientFacts } from "./registry.js";
import { callTool, listTools } from "./tool-calls.js";

/** What is known of a legacy client: nothing when its `initialize` did not succeed (§5). */
function legacyFacts({ legacyClient }: ConnectionState): ClientFacts {
  return {
    era: "legacy",
    protocolVersion: legacyClient?.protocolVersion ?? "",
    clientCapabilities: legacyClient?.clientCapabilities ?? {},
    ...(legacyClient?.clientInfo === undefined ? {} : { clientInfo: legacyClient.clientInfo }),
  };
}

function legacyInitialize(
  { server, state, wire }: Session,
  id: McpRequestId,
  params: unknown,
): void {
  const p = isMcpJsonObject(params) ? params : {};
  const requested = p["protocolVersion"];
  if (typeof requested !== "string") {
    wire.fail(id, MCP_ERROR_CODES.invalidParams, "initialize needs a protocolVersion");
    return;
  }
  const protocolVersion = LEGACY_PROTOCOL_VERSIONS.includes(requested)
    ? requested
    : (LEGACY_PROTOCOL_VERSIONS[0] ?? requested);
  state.legacyClient = {
    protocolVersion,
    clientInfo: asImplementation(p["clientInfo"]),
    clientCapabilities: isMcpJsonObject(p["capabilities"]) ? p["capabilities"] : {},
  };
  const body: McpJsonObject = {
    protocolVersion,
    capabilities: { tools: {} },
    serverInfo: server.info,
  };
  if (server.options.instructions !== undefined) {
    body["instructions"] = server.options.instructions;
  }
  wire.succeed(id, body, false);
}

export async function legacyRequest(
  session: Session,
  id: McpRequestId,
  method: string,
  params: unknown,
): Promise<void> {
  const { state, wire } = session;
  if (method === "initialize") {
    legacyInitialize(session, id, params);
    return;
  }
  if (method === "ping") {
    wire.succeed(id, {}, false);
    return;
  }
  if (method === "tools/list") {
    // Served even when `initialize` did not succeed (§5): nothing is known of the client then.
    await listTools(session, id, legacyFacts(state));
    return;
  }
  if (method === "tools/call" && state.legacyClient !== undefined) {
    await callTool(session, id, isMcpJsonObject(params) ? params : {}, legacyFacts(state));
    return;
  }
  wire.fail(id, MCP_ERROR_CODES.methodNotFound, `Method not found: ${method}`);
}
