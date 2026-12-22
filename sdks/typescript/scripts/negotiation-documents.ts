/** The published negotiation documents both negotiation guards read. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv from "ajv";
import { repoRoot } from "./paths.ts";

export const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(join(repoRoot, path), "utf8"));
export const HELLO_SCHEMA_PATH = "docs/spec/negotiation/hello.schema.json";

export const GITHUB_RAW_PREFIX = "https://raw.githubusercontent.com/nimbus-agent/nimbus-sdk/main/";

/** The one normative spelling. Every other copy is compared against this. */
export const VERSION_PATTERN = "^[1-9][0-9]*$";

export const HELLO_SCHEMA = readJson(HELLO_SCHEMA_PATH) as Record<string, unknown>;

export const newAjv = (): Ajv => new Ajv({ allErrors: true, strict: true });
