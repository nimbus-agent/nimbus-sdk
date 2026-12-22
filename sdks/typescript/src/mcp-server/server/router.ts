/**
 * One incoming message to its handling: the era latch, then requests, notifications and the
 * client's responses.
 *
 * @moduleStability experimental
 */

import {
  isMcpJsonObject,
  MCP_ERROR_CODES,
  type McpEra,
  type McpOutgoingMessage,
  META_PROTOCOL_VERSION,
} from "../protocol.js";
import { cancelled, createSession, isRequestId, type ServerFacts } from "./connection.js";
import { acceptResponse } from "./input-rounds.js";
import { legacyRequest } from "./legacy.js";
import { modernRequest } from "./modern.js";
import type { McpConnection, McpConnectOptions } from "./options.js";
import { cancel } from "./tool-calls.js";

/** The era the first request opens: legacy only for an `initialize` with no modern `_meta`, when served. */
function eraOfFirstRequest(method: string, params: unknown, serveLegacy: boolean): McpEra {
  const modernMeta =
    isMcpJsonObject(params) &&
    isMcpJsonObject(params["_meta"]) &&
    META_PROTOCOL_VERSION in params["_meta"];
  return method === "initialize" && !modernMeta && serveLegacy ? "legacy" : "modern";
}

export function openConnection(
  server: ServerFacts,
  send: (message: McpOutgoingMessage) => void,
  options: McpConnectOptions,
): McpConnection {
  const session = createSession(server, send, options);
  const { state, wire } = session;

  function receive(message: unknown): Promise<void> {
    if (state.closed) return Promise.resolve();
    if (!isMcpJsonObject(message)) {
      wire.fail(null, MCP_ERROR_CODES.invalidRequest, "Invalid request");
      return Promise.resolve();
    }
    const method = message["method"];
    const hasId = "id" in message;
    if (typeof method !== "string") {
      // With an id this is a RESPONSE: it is never answered. With neither, it is not JSON-RPC.
      if (!hasId) wire.fail(null, MCP_ERROR_CODES.invalidRequest, "Invalid request");
      else acceptResponse(session, message);
      return Promise.resolve();
    }
    const params = message["params"];
    if (!hasId) {
      if (method === "notifications/cancelled") cancel(state, params);
      return Promise.resolve();
    }
    const id = message["id"];
    if (!isRequestId(id)) {
      wire.fail(null, MCP_ERROR_CODES.invalidRequest, "Invalid request");
      return Promise.resolve();
    }
    // The latch: the FIRST request decides the era, synchronously, whatever is answered to it.
    const first = state.era === undefined;
    state.era ??= eraOfFirstRequest(method, params, state.serveLegacy);
    return state.era === "legacy"
      ? legacyRequest(session, id, method, params)
      : modernRequest(session, id, method, params, first);
  }

  return {
    receive,
    close: () => {
      state.closed = true;
      for (const controller of state.running.values()) controller.abort();
      state.running.clear();
      for (const settle of state.awaiting.values()) settle(cancelled());
    },
    get era() {
      return state.era;
    },
  };
}
