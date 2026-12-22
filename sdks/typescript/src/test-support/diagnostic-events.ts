/** The minimal diagnostic event the encode and parse tests start from. */

import type { EncodeResult, ParseResult } from "../diagnostics/event.js";

export const BASE = {
  ts: "2026-08-01T12:00:00.000Z",
  level: "info" as const,
  extensionId: "acme-gcal",
  event: "sync.page",
};

export const line = (result: EncodeResult): string => {
  if (!result.ok) throw new Error(`expected ok, got ${result.reason} at ${result.path}`);
  return result.line;
};

export const parseRejection = (result: ParseResult): { reason: string; path: string } => {
  if (result.ok) throw new Error(`expected a rejection, got ${JSON.stringify(result.event)}`);
  return { reason: result.reason, path: result.path };
};
