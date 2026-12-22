/** Everything the guard prints goes through here. */

export function out(text: string): void {
  process.stdout.write(text);
}

/** Percent-encode the characters GitHub's annotation format treats as delimiters. */
export function encodeAnnotation(message: string): string {
  return message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}
