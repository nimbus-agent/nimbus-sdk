/**
 * Running a handler through the rounds of input it asks for, and taking the client's answers.
 *
 * @moduleStability experimental
 */

import { type McpInputRequest, McpInputRequired } from "../input.js";
import { isMcpJsonObject, type McpJsonObject } from "../protocol.js";
import { type ConnectionState, cancelled, idKey, isRequestId, type Session } from "./connection.js";
import {
  errorBody,
  inputRefusal,
  inputRequiredBody,
  TOOL_FAILED,
  toolResultBody,
} from "./results.js";
import type { McpTool, McpToolContext } from "./tool.js";

const MAX_LEGACY_INPUT_ROUNDS = 5;

/**
 * The context of a call's first round. A modern retry carries the answers and the state back in
 * the request itself.
 */
function firstContext(
  params: McpJsonObject,
  base: Omit<McpToolContext, "signal">,
  signal: AbortSignal,
): McpToolContext {
  const modern = base.era === "modern";
  const responses = params["inputResponses"];
  const state = params["requestState"];
  return {
    ...base,
    signal,
    ...(modern && isMcpJsonObject(responses) ? { inputResponses: responses } : {}),
    ...(modern && typeof state === "string" ? { requestState: state } : {}),
  };
}

/** Asks a legacy client one question and resolves with its answer, or a cancel. */
function askLegacy(
  { state, wire }: Session,
  request: McpInputRequest,
  signal: AbortSignal,
): Promise<McpJsonObject> {
  // A call already cancelled asks nothing: the client has stopped listening for it.
  if (signal.aborted) return Promise.resolve(cancelled());
  return new Promise((resolve) => {
    state.inputSequence += 1;
    const requestId = `nimbus-sdk-${String(state.inputSequence)}`;
    const key = idKey(requestId);
    const settle = (answer: McpJsonObject): void => {
      if (!state.awaiting.delete(key)) return;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(answer);
    };
    const onAbort = (): void => settle(cancelled());
    const timer = setTimeout(() => settle(cancelled()), state.inputTimeoutMs);
    state.awaiting.set(key, settle);
    signal.addEventListener("abort", onAbort, { once: true });
    wire.reply({ jsonrpc: "2.0", id: requestId, method: request.method, params: request.params });
  });
}

/** Why a legacy round may not ask the client, in the order checked, or undefined when it may. */
function legacyRoundRefusal(
  state: ConnectionState,
  signal: AbortSignal,
  entries: readonly unknown[],
  round: number,
): string | undefined {
  // Cancelled while the handler ran: no further round. The call is not answered at all.
  if (signal.aborted) return TOOL_FAILED;
  if (!state.legacyShim) return "This server cannot ask a legacy client for input";
  if (entries.length === 0) return "An input request must ask the client something";
  if (round > MAX_LEGACY_INPUT_ROUNDS) return "Too many input requests";
  return undefined;
}

/**
 * Runs the handler, and on a legacy connection keeps running it while it asks for input. The
 * returned body is what the call answers with: a tool result, or (modern era) the
 * `input_required` interim result.
 */
export async function runHandler(
  session: Session,
  tool: McpTool,
  params: McpJsonObject,
  base: Omit<McpToolContext, "signal">,
  signal: AbortSignal,
): Promise<McpJsonObject> {
  const args = params["arguments"] === undefined ? {} : params["arguments"];
  let ctx = firstContext(params, base, signal);
  for (let round = 1; ; round += 1) {
    const result = await tool.handler(args, ctx);
    if (!(result instanceof McpInputRequired)) return toolResultBody(result);
    const refusal = inputRefusal(result, base.clientCapabilities);
    if (refusal !== undefined) return errorBody(refusal);
    const entries = Object.entries(result.inputRequests ?? {});
    if (base.era === "modern") return inputRequiredBody(result, entries);
    const stop = legacyRoundRefusal(session.state, signal, entries, round);
    if (stop !== undefined) return errorBody(stop);
    // Each round needs the previous round's answers: the rounds cannot run concurrently.
    const answers = await Promise.all(
      entries.map(
        async ([key, request]) => [key, await askLegacy(session, request, signal)] as const,
      ),
    );
    ctx = {
      ...base,
      signal,
      inputResponses: Object.fromEntries(answers),
      ...(result.requestState === undefined ? {} : { requestState: result.requestState }),
    };
  }
}

/** A response from the client: the answer to a legacy input request, or nothing we asked. */
export function acceptResponse({ state }: Session, message: McpJsonObject): void {
  const id = message["id"];
  if (!isRequestId(id)) return;
  const settle = state.awaiting.get(idKey(id));
  if (settle === undefined) return;
  // A JSON-RPC error, or a result that is not an object, counts as the client cancelling.
  settle(isMcpJsonObject(message["result"]) ? message["result"] : cancelled());
}
