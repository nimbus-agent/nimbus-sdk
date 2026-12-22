/**
 * The contract suite an extension runs: the manifest rules and the v1 runtime shapes.
 *
 * @moduleStability frozen
 */

import { type AuditLogger, createScopedAuditLogger } from "../audit-logger.js";
import { type HitlRequest, isHitlRequest } from "../hitl-request.js";
import type { ExtensionManifest } from "../types.js";
import { ExtensionContractError } from "./contract-error.js";
import { validateManifest } from "./manifest-rules.js";

/**
 * One of the two v1 self-checks `runContractTests` ends with, both of which check this SDK's
 * own code — here the logger `createScopedAuditLogger` builds — so in a working build
 * neither can fail. Each takes the thing it checks as a parameter so its tests can hand it
 * a broken one, and is exported for those tests alone: `index.ts` re-exports this module by
 * name, so neither self-check reaches the published surface.
 */
export function assertV1AuditLoggerShape(
  logger: AuditLogger /* NOSONAR S1874: the deprecated logger is what this v1 self-check verifies */,
  extensionId: string,
): void {
  const ret = logger.log("test.action", {});
  if (typeof ret.then !== "function") {
    throw new ExtensionContractError(
      `AuditLogger.log must return a Promise (extension ${extensionId})`,
    );
  }
}

/**
 * The other v1 self-check, against `isHitlRequest` unless a test passes a stand-in. Same
 * arrangement as {@link assertV1AuditLoggerShape}: exported for its tests, never re-exported.
 */
export function assertV1HitlRequestGuard(guard: (value: unknown) => boolean = isHitlRequest): void {
  const good: HitlRequest = { actionId: "x", summary: "y" };
  if (!guard(good)) {
    throw new ExtensionContractError("isHitlRequest must accept a valid HitlRequest");
  }
  if (guard({})) {
    throw new ExtensionContractError("isHitlRequest must reject an empty object");
  }
  if (guard({ actionId: "", summary: "y" })) {
    throw new ExtensionContractError("isHitlRequest must reject empty actionId");
  }
}

/**
 * Validates a {@link ExtensionManifest} for CI / `nimbus test` (no network, no Gateway).
 */
export async function /* NOSONAR S7503: frozen async API; without async a failed check would throw instead of rejecting */ runContractTests(
  manifest: ExtensionManifest,
): Promise<void> {
  const violations = validateManifest(manifest);
  if (violations.length > 0) {
    throw new ExtensionContractError(violations.map((v) => v.message).join("; "));
  }
  assertV1HitlRequestGuard();
  assertV1AuditLoggerShape(
    createScopedAuditLogger(manifest.id, async () => {}),
    manifest.id,
  );
}
