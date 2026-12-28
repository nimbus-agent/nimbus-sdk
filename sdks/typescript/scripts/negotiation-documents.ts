/** The published negotiation documents both negotiation guards read. */

import { readJson } from "./paths.ts";

export const HELLO_SCHEMA_PATH = "docs/spec/negotiation/hello.schema.json";

export const GITHUB_RAW_PREFIX = "https://raw.githubusercontent.com/nimbus-agent/nimbus-sdk/main/";

/** The one normative spelling. Every other copy is compared against this. */
export const VERSION_PATTERN = "^[1-9][0-9]*$";

export const HELLO_SCHEMA = readJson(HELLO_SCHEMA_PATH) as Record<string, unknown>;
