/**
 * What a tool is: its definition, what its handler is told, and what it answers.
 *
 * @moduleStability experimental
 */

import type { McpInputRequired } from "../input.js";
import type { McpEra, McpImplementation, McpJsonObject } from "../protocol.js";

/** One block of a tool result. The layer passes blocks through; it does not interpret them. */
export type McpContentBlock = { type: string; [key: string]: unknown };

/** What a tool handler returns. */
export interface McpToolResult {
  content: McpContentBlock[];
  /** True when the tool itself failed; the model sees `content` as the failure. */
  isError?: boolean;
  structuredContent?: McpJsonObject;
}

/** What a tool handler is told about the call. */
export interface McpToolContext {
  readonly era: McpEra;
  readonly protocolVersion: string;
  /** Per request in the modern era; from `initialize` in the legacy era. Unverified. */
  readonly clientInfo?: McpImplementation;
  readonly clientCapabilities: McpJsonObject;
  /** Aborted when the client cancels this request, or the connection closes. */
  readonly signal: AbortSignal;
  /**
   * The client's answers to an earlier `inputRequired`, under the keys the handler chose. Present
   * only on the retry. The values are whatever the client sent, unvalidated.
   */
  readonly inputResponses?: McpJsonObject;
  /** The `requestState` of an earlier `inputRequired`, as the client returned it. UNTRUSTED. */
  readonly requestState?: string;
}

/** What the `tools` option is told about the request it is answering. */
export interface McpToolsContext {
  /** `list` for `tools/list`; `call` for the lookup a `tools/call` makes. */
  readonly purpose: "list" | "call";
  readonly era: McpEra;
  /** Empty on a legacy connection whose `initialize` did not succeed. */
  readonly protocolVersion: string;
  /** Per request in the modern era; from `initialize` in the legacy era. Unverified. */
  readonly clientInfo?: McpImplementation;
  /** Per request in the modern era; from `initialize` in the legacy era, `{}` when that failed. */
  readonly clientCapabilities: McpJsonObject;
}

/** A tool definition. `inputSchema` is a JSON Schema object the layer sends but does NOT enforce. */
export interface McpTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: McpJsonObject;
  annotations?: McpJsonObject;
  /**
   * `args` is whatever the client sent, unvalidated: narrow it. Throw `McpToolError` to answer the
   * model with a message of your choosing; any other throw is answered as `Tool failed`.
   */
  handler(
    args: unknown,
    ctx: McpToolContext,
  ): Promise<McpToolResult | McpInputRequired> | McpToolResult | McpInputRequired;
}

/**
 * A tool failure whose message the handler chose to show the model. Any OTHER thrown value becomes
 * the fixed text `Tool failed`: an unexpected exception can hold a path or a secret.
 */
export class McpToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "McpToolError";
  }
}
