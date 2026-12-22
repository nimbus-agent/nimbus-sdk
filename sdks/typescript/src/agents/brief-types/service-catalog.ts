/**
 * Ownership answers, and the sourced values the service catalog supplies.
 *
 * @moduleStability stable
 */

export type OwnershipOwner = {
  externalId: string;
  label: string;
  /** The edge weight: this owner's recency-weighted share of the target, 0..1. */
  share: number;
  /** False when the id is the `git:<email>` fallback — no person row matched. */
  resolved: boolean;
};

/**
 * Diagnostics from the ownership pass. Published because `OwnershipBrief`
 * carries it, not because a reader is expected to render it.
 */
export type OwnershipCoverage = {
  lastPassAt: number | null;
  lastDurationMs: number;
  rootsTotal: number;
  rootsCovered: number;
  rootsWithRemote: number;
  filesCovered: number;
  filesExcluded: number;
  servicesBound: number;
  ownersEmitted: number;
  entitiesReaped: number;
};

/** One ranked target — the requested path, its parent directory, or a service. */
export type OwnershipTargetView = {
  kind: "source_file" | "directory" | "service";
  /** What to print: the root-relative path, `(repository root)`, or the service id. */
  displayPath: string;
  owners: OwnershipOwner[];
  /**
   * `null` means NOT RECORDED — never "no truncation". Rows written before the
   * floor/cap split carry no `ownersAboveFloor`, and their `truncated` boolean
   * conflated two different facts, so it is discarded rather than reported.
   */
  ownerCount: number | null;
  ownersAboveFloor: number | null;
  truncated: boolean | null;
};

/**
 * The service a path's root (or the requested service) rolls up to. Gateway:
 * `servicecatalog/file-owner-lookup.ts` (`ServiceAnswer`).
 *
 * Either one service with its owners, or several ids when the root's repository is bound to
 * more than one — the gateway never picks the first. `owners` is optional because a gateway
 * from before the CODEOWNERS answer (Nimbus #2270) sent `{ id }` alone.
 */
export type OwnershipServiceAnswer =
  | { id: string; owners?: CatalogSourced<string>[] }
  | { ambiguous: string[] };

/**
 * A path's CODEOWNERS answer. Gateway: `servicecatalog/file-owner-lookup.ts`
 * (`CodeownersAnswer`). Only `found` names owners; every other status says why there are none,
 * and none of them means "unowned" except `no_match`.
 */
export type OwnershipCodeownersAnswer =
  | {
      status: "found";
      owners: string[];
      file: string;
      /** The deciding rule's line. */
      line: number;
      /** Every contributing section's rule line, in section order (one entry for GitHub). */
      lines: number[];
    }
  | { status: "no_match"; file: string }
  | { status: "fetch_failed"; detail: string }
  | { status: "no_file" | "not_fetched" | "not_bound" | "unsupported_provider" | "no_repo" };

/** Where a service-catalog fact came from. Shared by `excellence` and `ownership`. */
export type CatalogServiceSource = "nimbus.toml" | "backstage" | "catalog-info" | "CODEOWNERS";

/** A value with the catalog source that supplied it. */
export type CatalogSourced<T> = { value: T; source: CatalogServiceSource };
