/**
 * The bodies the layer sends for tools: a listing entry, a call's result, its failures, and an
 * input request.
 *
 * @moduleStability experimental
 */

import type { McpInputRequest, McpInputRequired } from "../input.js";
import { isMcpJsonObject, type McpJsonObject } from "../protocol.js";
import { type McpTool, McpToolError } from "./tool.js";

export const TOOL_FAILED = "Tool failed";

export function toolEntry(tool: McpTool): McpJsonObject {
  const entry: McpJsonObject = { name: tool.name };
  if (tool.title !== undefined) entry["title"] = tool.title;
  entry["description"] = tool.description;
  entry["inputSchema"] = tool.inputSchema;
  if (tool.annotations !== undefined) entry["annotations"] = tool.annotations;
  return entry;
}

/** The handler's result as sent: only the members the layer knows, or the fixed failure. */
export function toolResultBody(result: unknown): McpJsonObject {
  if (!isMcpJsonObject(result) || !Array.isArray(result["content"])) {
    return { content: [{ type: "text", text: TOOL_FAILED }], isError: true };
  }
  const body: McpJsonObject = { content: result["content"] };
  if (isMcpJsonObject(result["structuredContent"])) {
    body["structuredContent"] = result["structuredContent"];
  }
  if (result["isError"] === true) body["isError"] = true;
  return body;
}

export function errorBody(text: string): McpJsonObject {
  return { content: [{ type: "text", text }], isError: true };
}

/**
 * Why an input request may not be sent, or undefined when it may. The protocol requires at least
 * one of the two members, and forbids asking for what the client did not declare.
 */
export function inputRefusal(
  asked: McpInputRequired,
  capabilities: McpJsonObject,
): string | undefined {
  const requests = Object.values(asked.inputRequests ?? {});
  if (requests.length === 0 && asked.requestState === undefined) {
    return "An input request must carry inputRequests or requestState";
  }
  const elicitation = capabilities["elicitation"];
  for (const request of requests) {
    if (request.method !== "elicitation/create" || !isMcpJsonObject(request.params)) {
      return "Only elicitation/create can be asked of the client";
    }
    if (!isMcpJsonObject(elicitation)) return "This client cannot be asked for input";
    const mode = request.params["mode"] ?? "form";
    // An EMPTY elicitation capability is how the 2025 revisions declared form support.
    const declared =
      mode === "form"
        ? "form" in elicitation || Object.keys(elicitation).length === 0
        : mode === "url" && "url" in elicitation;
    if (!declared) return "This client cannot be asked for input";
  }
  return undefined;
}

export function failureBody(thrown: unknown): McpJsonObject {
  const text = thrown instanceof McpToolError ? thrown.message : TOOL_FAILED;
  return { content: [{ type: "text", text }], isError: true };
}

/** The modern era's `input_required` interim result: the handler's requests and state, as asked. */
export function inputRequiredBody(
  asked: McpInputRequired,
  entries: readonly (readonly [string, McpInputRequest])[],
): McpJsonObject {
  const body: McpJsonObject = { resultType: "input_required" };
  if (entries.length > 0) body["inputRequests"] = Object.fromEntries(entries);
  if (asked.requestState !== undefined) body["requestState"] = asked.requestState;
  return body;
}
