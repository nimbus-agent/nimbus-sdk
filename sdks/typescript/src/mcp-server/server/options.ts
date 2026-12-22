/**
 * The shapes of a server, of one connection to it, and of the options each takes.
 *
 * @moduleStability experimental
 */

import type { McpEra, McpImplementation, McpOutgoingMessage } from "../protocol.js";
import type { McpTool, McpToolsContext } from "./tool.js";

export interface McpServerOptions {
  name: string;
  version: string;
  title?: string;
  instructions?: string;
  /**
   * The whole tool set, read (and awaited) at every `tools/list` and `tools/call`. Use it when the
   * set follows state outside this process, or depends on who is asking: it is told which of the
   * two requests it is answering and what that request's client declared. A tool returned for
   * `call` and not for `list` is callable and unlisted. Exclusive with `server.tool`.
   */
  tools?: (ctx: McpToolsContext) => readonly McpTool[] | Promise<readonly McpTool[]>;
  /** How long a modern client may cache `tools/list`. Default: not at all, and privately. */
  toolsCache?: { ttlMs: number; cacheScope: "public" | "private" };
  /**
   * On a LEGACY connection, deliver a handler's `inputRequired` as the old server-to-client
   * request and run the handler again with the answers. Default true. With `false`, a handler
   * that asks for input on a legacy connection fails as a tool error.
   */
  legacyInputShim?: boolean;
}

export interface McpConnectOptions {
  /** `reject` refuses the `initialize` handshake: the connection serves 2026-07-28 only. */
  legacy?: "serve" | "reject";
  /**
   * How long a legacy client has to answer one input request before it counts as a cancel, in
   * milliseconds. Default 600000.
   */
  legacyInputTimeoutMs?: number;
}

/** One client connection. */
export interface McpConnection {
  /**
   * Handles one parsed JSON-RPC message. The era is decided synchronously, before the returned
   * promise first yields, so messages may be handed in without awaiting the previous one.
   */
  receive(message: unknown): Promise<void>;
  /** Aborts every call still running. Nothing is sent afterwards. */
  close(): void;
  /** The era this connection latched to, or undefined before its first request. */
  readonly era: McpEra | undefined;
}

export interface McpServer {
  readonly info: McpImplementation;
  /** Registers a tool. Throws on a duplicate name, and on a server built with `tools`. */
  tool(definition: McpTool): void;
  /** Removes a registered tool; false when there was none. */
  removeTool(name: string): boolean;
  /** Opens a connection that sends its replies through `send`. */
  connect(send: (message: McpOutgoingMessage) => void, options?: McpConnectOptions): McpConnection;
}
