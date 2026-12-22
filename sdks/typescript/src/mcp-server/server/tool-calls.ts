/**
 * `tools/list`, `tools/call`, and the cancellation of a running call, in both eras.
 *
 * @moduleStability experimental
 */

import type { McpRequestId } from "../protocol.js";
import { isMcpJsonObject, MCP_ERROR_CODES, type McpJsonObject } from "../protocol.js";
import { McpStateError } from "../state.js";
import { type ConnectionState, idKey, isRequestId, type Session } from "./connection.js";
import { runHandler } from "./input-rounds.js";
import type { ClientFacts } from "./registry.js";
import { failureBody, toolEntry } from "./results.js";
import type { McpTool, McpToolContext } from "./tool.js";

const TOOL_LIST_UNAVAILABLE = "The tool list is unavailable";

export async function listTools(
  { server, wire }: Session,
  id: McpRequestId,
  client: ClientFacts,
): Promise<void> {
  const modern = client.era === "modern";
  let tools: readonly McpTool[];
  try {
    tools = await server.registry.currentTools("list", client);
  } catch {
    wire.fail(id, MCP_ERROR_CODES.internalError, TOOL_LIST_UNAVAILABLE);
    return;
  }
  const body: McpJsonObject = { tools: tools.map(toolEntry) };
  if (modern) {
    body["ttlMs"] = server.toolsCache.ttlMs;
    body["cacheScope"] = server.toolsCache.cacheScope;
  }
  wire.succeed(id, body, modern);
}

/** The body a handler's throw answers with, or undefined when it was answered as an error. */
function handlerFailure(
  { wire }: Session,
  id: McpRequestId,
  thrown: unknown,
  signal: AbortSignal,
): McpJsonObject | undefined {
  if (!(thrown instanceof McpStateError)) return failureBody(thrown);
  // A state that fails verification is a protocol error, never a result (spec §11).
  if (!signal.aborted) wire.fail(id, MCP_ERROR_CODES.invalidParams, "Invalid request state");
  return undefined;
}

export async function callTool(
  session: Session,
  id: McpRequestId,
  params: McpJsonObject,
  ctxBase: Omit<McpToolContext, "signal">,
): Promise<void> {
  const { server, state, wire } = session;
  const name = params["name"];
  if (typeof name !== "string") {
    wire.fail(id, MCP_ERROR_CODES.invalidParams, "tools/call needs a tool name");
    return;
  }
  // Registered BEFORE the first await: a cancellation that arrives right behind its request
  // (the same read, on stdio) must find the call, even though the handler has not started.
  const controller = new AbortController();
  const key = idKey(id);
  state.running.set(key, controller);
  const signal = controller.signal;
  try {
    let tool: McpTool | undefined;
    try {
      tool = (await server.registry.currentTools("call", ctxBase)).find((t) => t.name === name);
    } catch {
      if (!signal.aborted) wire.fail(id, MCP_ERROR_CODES.internalError, TOOL_LIST_UNAVAILABLE);
      return;
    }
    // Cancelled while the tool set was being read: the handler never runs.
    if (signal.aborted) return;
    if (tool === undefined) {
      wire.fail(id, MCP_ERROR_CODES.invalidParams, `Unknown tool: ${name}`);
      return;
    }
    let body: McpJsonObject | undefined;
    try {
      body = await runHandler(session, tool, params, ctxBase, signal);
    } catch (error_) {
      body = handlerFailure(session, id, error_, signal);
    }
    // A cancelled request gets no response (the client has stopped waiting for one).
    if (body !== undefined && !signal.aborted) wire.succeed(id, body, ctxBase.era === "modern");
  } finally {
    if (state.running.get(key) === controller) state.running.delete(key);
  }
}

/** `notifications/cancelled`: aborts the call it names, if that call is still running. */
export function cancel(state: ConnectionState, params: unknown): void {
  if (!isMcpJsonObject(params)) return;
  const requestId = params["requestId"];
  if (!isRequestId(requestId)) return;
  state.running.get(idKey(requestId))?.abort();
}
