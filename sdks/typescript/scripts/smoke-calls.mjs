/**
 * One real call per module, executed against the built `dist/` under plain Node.
 *
 * The point is to *execute* code, not to touch a binding: the defect that motivated this
 * file was a `require(` inside a function body, invisible to a smoke test that only
 * imports. Each entry should call something that runs the module's actual work.
 *
 * `module` values are the keys `modulesInSurface()` produces — the same set the
 * documentation guard derives from `buildSurface()`. `scripts/smoke-calls.test.ts` asserts
 * this list covers every one of them, so adding a battery fails until it has a call here.
 *
 * Each `run` receives the eight entry points already imported by the smoke, so no entry
 * re-resolves them.
 */

import { CONTRACT_CALLS } from "./smoke-calls/contracts.mjs";
import { ROOT_CALLS } from "./smoke-calls/root.mjs";
import { TOOLING_CALLS } from "./smoke-calls/tooling.mjs";

export const SMOKE_CALLS = [...ROOT_CALLS, ...TOOLING_CALLS, ...CONTRACT_CALLS];
