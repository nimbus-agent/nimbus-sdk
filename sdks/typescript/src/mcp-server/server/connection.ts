/**
 * The state of one client connection, and the only way anything is written to it.
 *
 * @moduleStability experimental
 */

import {
  isMcpJsonObject,
  type McpEra,
  type McpImplementation,
  type McpJsonObject,
  type McpOutgoingMessage,
  type McpRequestId,
  META_SERVER_INFO,
} from "../protocol.js";
import type { McpConnectOptions, McpServerOptions } from "./options.js";
import type { ToolRegistry } from "./registry.js";

const DEFAULT_LEGACY_INPUT_TIMEOUT_MS = 600_000;

export interface LegacyClient {
  protocolVersion: string;
  clientInfo: McpImplementation | undefined;
  clientCapabilities: McpJsonObject;
}

export interface ConnectionState {
  readonly serveLegacy: boolean;
  readonly legacyShim: boolean;
  readonly inputTimeoutMs: number;
  era: McpEra | undefined;
  legacyClient: LegacyClient | undefined;
  closed: boolean;
  /** The calls that can still be cancelled, by `idKey`. */
  readonly running: Map<string, AbortController>;
  /** Legacy input requests the client has not answered yet, by the id the layer gave them. */
  readonly awaiting: Map<string, (answer: McpJsonObject) => void>;
  inputSequence: number;
}

/** What every connection of one server shares. */
export interface ServerFacts {
  readonly info: McpImplementation;
  readonly options: McpServerOptions;
  readonly registry: ToolRegistry;
  readonly toolsCache: { ttlMs: number; cacheScope: "public" | "private" };
}

/** The writes a connection makes. Nothing is sent once it has closed. */
export interface Wire {
  reply(message: McpOutgoingMessage): void;
  fail(id: McpRequestId | null, code: number, message: string, data?: McpJsonObject): void;
  /** A result in the connection's era: the modern envelope is added here and nowhere else. */
  succeed(id: McpRequestId, body: McpJsonObject, modern: boolean): void;
}

/** One connection: the server it belongs to, its state, and its way out. */
export interface Session {
  readonly server: ServerFacts;
  readonly state: ConnectionState;
  readonly wire: Wire;
}

/**
 * The answer the layer makes up when the client gave none. A NEW object each time: it is handed
 * to a handler, and a handler that changed a shared one would change every later answer.
 */
export const cancelled = (): McpJsonObject => ({ action: "cancel" });

export function isRequestId(value: unknown): value is McpRequestId {
  return typeof value === "string" || (typeof value === "number" && Number.isFinite(value));
}

/** A pending-call key that keeps the string `"1"` and the number `1` apart. */
export function idKey(id: McpRequestId): string {
  return `${typeof id}:${String(id)}`;
}

export function asImplementation(value: unknown): McpImplementation | undefined {
  if (!isMcpJsonObject(value)) return undefined;
  const name = value["name"];
  const version = value["version"];
  if (typeof name !== "string" || typeof version !== "string") return undefined;
  const title = value["title"];
  return typeof title === "string" ? { name, version, title } : { name, version };
}

export function createSession(
  server: ServerFacts,
  send: (message: McpOutgoingMessage) => void,
  options: McpConnectOptions,
): Session {
  const state: ConnectionState = {
    serveLegacy: (options.legacy ?? "serve") === "serve",
    legacyShim: server.options.legacyInputShim !== false,
    inputTimeoutMs: options.legacyInputTimeoutMs ?? DEFAULT_LEGACY_INPUT_TIMEOUT_MS,
    era: undefined,
    legacyClient: undefined,
    closed: false,
    running: new Map(),
    awaiting: new Map(),
    inputSequence: 0,
  };

  function reply(message: McpOutgoingMessage): void {
    if (!state.closed) send(message);
  }

  return {
    server,
    state,
    wire: {
      reply,
      fail: (id, code, message, data) => {
        reply({
          jsonrpc: "2.0",
          id,
          error: data === undefined ? { code, message } : { code, message, data },
        });
      },
      succeed: (id, body, modern) => {
        const result: McpJsonObject = modern
          ? { resultType: "complete", ...body, _meta: { [META_SERVER_INFO]: server.info } }
          : body;
        reply({ jsonrpc: "2.0", id, result });
      },
    },
  };
}
