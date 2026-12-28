/** Reading one segment of a compact JWT in a test, independently of the code that wrote it. */

export function decodeJwtSegment(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as Record<string, unknown>;
}
