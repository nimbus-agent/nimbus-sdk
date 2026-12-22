/**
 * Request routing in the modern era: every request carries its own version and capabilities.
 *
 * @moduleStability experimental
 */

import {
  isMcpJsonObject,
  LEGACY_PROTOCOL_VERSIONS,
  MCP_ERROR_CODES,
  type McpJsonObject,
  type McpRequestId,
  META_CLIENT_CAPABILITIES,
  META_CLIENT_INFO,
  META_PROTOCOL_VERSION,
  MODERN_PROTOCOL_VERSION,
} from "../protocol.js";
import { asImplementation, type Session } from "./connection.js";
import type { ClientFacts } from "./registry.js";
import { callTool, listTools } from "./tool-calls.js";

const DISCOVER_TTL_MS = 3_600_000;

/** The versions an `UnsupportedProtocolVersionError` offers on this connection. */
function supported({ state }: Session): string[] {
  return state.serveLegacy
    ? [MODERN_PROTOCOL_VERSION, ...LEGACY_PROTOCOL_VERSIONS]
    : [MODERN_PROTOCOL_VERSION];
}

/**
 * `initialize` on a modern connection. The handshake does not exist in this era. As the
 * connection's opener, on a server that refuses the legacy era, it is told which version to
 * use instead.
 */
function modernInitialize(
  session: Session,
  id: McpRequestId,
  params: unknown,
  first: boolean,
  hasVersion: boolean,
): void {
  const { state, wire } = session;
  if (first && !hasVersion && !state.serveLegacy) {
    const requested =
      isMcpJsonObject(params) && typeof params["protocolVersion"] === "string"
        ? params["protocolVersion"]
        : "";
    wire.fail(id, MCP_ERROR_CODES.unsupportedProtocolVersion, "Unsupported protocol version", {
      supported: supported(session),
      requested,
    });
    return;
  }
  wire.fail(id, MCP_ERROR_CODES.methodNotFound, "Method not found: initialize");
}

function discover({ server, wire }: Session, id: McpRequestId): void {
  const body: McpJsonObject = {
    supportedVersions: [MODERN_PROTOCOL_VERSION],
    capabilities: { tools: {} },
  };
  if (server.options.instructions !== undefined) {
    body["instructions"] = server.options.instructions;
  }
  body["ttlMs"] = DISCOVER_TTL_MS;
  body["cacheScope"] = "public";
  wire.succeed(id, body, true);
}

export async function modernRequest(
  session: Session,
  id: McpRequestId,
  method: string,
  params: unknown,
  first: boolean,
): Promise<void> {
  const { wire } = session;
  const meta = isMcpJsonObject(params) && isMcpJsonObject(params["_meta"]) ? params["_meta"] : {};
  const hasVersion = META_PROTOCOL_VERSION in meta;
  if (method === "initialize") {
    modernInitialize(session, id, params, first, hasVersion);
    return;
  }
  if (!hasVersion) {
    wire.fail(id, MCP_ERROR_CODES.invalidParams, "Missing protocol version");
    return;
  }
  const version = meta[META_PROTOCOL_VERSION];
  const capabilities = meta[META_CLIENT_CAPABILITIES];
  if (typeof version !== "string") {
    wire.fail(id, MCP_ERROR_CODES.invalidParams, "The protocol version must be a string");
    return;
  }
  if (!isMcpJsonObject(capabilities)) {
    wire.fail(id, MCP_ERROR_CODES.invalidParams, "Missing client capabilities");
    return;
  }
  if (version !== MODERN_PROTOCOL_VERSION) {
    wire.fail(id, MCP_ERROR_CODES.unsupportedProtocolVersion, "Unsupported protocol version", {
      supported: supported(session),
      requested: version,
    });
    return;
  }
  if (method === "server/discover") {
    discover(session, id);
    return;
  }
  const clientInfo = asImplementation(meta[META_CLIENT_INFO]);
  const base: ClientFacts = {
    era: "modern",
    protocolVersion: version,
    clientCapabilities: capabilities,
    ...(clientInfo === undefined ? {} : { clientInfo }),
  };
  if (method === "tools/list") {
    await listTools(session, id, base);
    return;
  }
  if (method === "tools/call") {
    await callTool(session, id, isMcpJsonObject(params) ? params : {}, base);
    return;
  }
  wire.fail(id, MCP_ERROR_CODES.methodNotFound, `Method not found: ${method}`);
}
