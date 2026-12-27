/**
 * Shared types for Nimbus extensions
 *
 * @moduleStability frozen
 */

import type { KnownItemType } from "./item-types.js";

/**
 * An indexed item's type. Open by design — see `item-types.ts`. The
 * `(string & {})` arm keeps editor autocomplete for KnownItemType while
 * accepting types a newer gateway emits.
 */
export type ItemType = KnownItemType | (string & {});

export interface NimbusItem {
  id: string;
  service: string;
  itemType: ItemType;
  name: string;
  mimeType?: string;
  sizeBytes?: number;
  createdAt?: number;
  modifiedAt?: number;
  url?: string;
  parentId?: string;
  rawMeta?: Record<string, unknown>;
}

export interface ExtensionManifest {
  $schema?: string;
  id: string;
  displayName: string;
  version: string;
  description: string;
  author: string;
  homepage?: string;
  icon?: string;
  entrypoint: string;
  runtime: "bun" | "node" | "python";
  // The array form is deprecated (removed at contract v2). The object form
  // `{ network?: string[]; filesystem?: { read?: string[]; write?: string[] } }` (RFC-0024)
  // already VALIDATES, but this type widens to include it only in a later major — see
  // docs/DEPRECATION-POLICY.md. A `//` comment, not JSDoc: JSDoc on this member would
  // change the generated api-surface golden, and the surface guard reads that as an
  // extension of a frozen type.

  permissions: Array<"read" | "write" | "delete">;
  hitlRequired: Array<"write" | "delete">;
  oauth?: {
    provider: string;
    scopes: string[];
    authUrl: string;
    tokenUrl: string;
    pkce: boolean;
  };
  syncInterval?: number;
  tags?: string[];
  /**
   * The contract majors this connector speaks — see `docs/spec/negotiation/v1/`.
   *
   * Optional, and absence means `["1"]` for evaluation — but a manifest that omits the field does
   * not take part in the handshake (contract-version.md §4, RFC-0023). Not the same axis as
   * `minNimbusVersion`, which is a floor on the gateway product. Becomes required at the next
   * contract major.
   */
  contractVersions?: string[];
  minNimbusVersion: string;
}
