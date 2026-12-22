/** Reading hard-wrapped Markdown prose. */

/** These documents are hard-wrapped, so a gated sentence can straddle a line break. */
export const flatten = (text: string): string => text.replace(/\s+/g, " ").trim();
