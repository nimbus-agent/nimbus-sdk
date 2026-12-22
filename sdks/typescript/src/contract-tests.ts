/** @moduleStability frozen */

export { ExtensionContractError } from "./contract-tests/contract-error.js";
export { MANIFEST_RULES, validateManifest } from "./contract-tests/manifest-rules.js";
export {
  assertNoRowDataTools,
  findRowDataTools,
  ROW_DATA_TOOL_SEGMENTS,
  type RowDataToolCandidate,
  type RowDataViolation,
} from "./contract-tests/row-data-tools.js";
export type { ManifestRule, ManifestViolation } from "./contract-tests/rule-shapes.js";
export {
  assertV1AuditLoggerShape,
  assertV1HitlRequestGuard,
  runContractTests,
} from "./contract-tests/run.js";
