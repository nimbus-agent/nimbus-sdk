/**
 * Public API-surface guard — extractor.
 *
 * Renders the exported surface of every `exports` entry point into a committed
 * golden file (`docs/api-surface.md`) so an unintended change to the published
 * contract fails CI. Intentional changes are re-baselined with
 * `bun run api:surface` and must carry the matching semver bump — see
 * docs/ROADMAP.md#7-versioning--compatibility.
 *
 * Reads the emitted `.d.ts` text rather than using the TypeScript compiler API:
 * TypeScript 7 no longer ships one (`ts.createProgram` is undefined; a checker
 * exists only under the explicitly unstable `typescript/unstable/*` paths). Text
 * extraction also checks the artifact that actually ships instead of the sources
 * it was built from.
 *
 * The parser either understands a construct or refuses it. It must never silently
 * under-report the surface — a guard that quietly misses an export is worse than
 * no guard at all.
 *
 * Known limitation: the golden file records each export's own top-level statement
 * text and nothing one hop away. A type that is referenced in a public signature but
 * is not itself exported from a barrel can change — including in a way that breaks
 * every consumer — while `docs/api-surface.md` stays byte-identical, because the guard
 * never looks inside the exported declaration's referenced types. Live examples in this
 * package: `ExtensionServerOptions` (referenced by `NimbusExtensionServer`'s constructor
 * but not itself re-exported from `src/index.ts`), `SignedManifestShape` (referenced by
 * `signManifest` and `verifyManifestSignature`), and `RunSandboxContractTestsOptions`.
 * Adding a required field to `ExtensionServerOptions`, for instance, breaks every
 * consumer that constructs a server, and this guard stays green. Transitively including
 * referenced types is a substantial design change and is out of scope here — this guard
 * only ever catches an add, remove, rename, or change to an export's own declaration text.
 */

import { writeFileSync } from "node:fs";
import {
  buildSurface,
  collectEntryPoints,
  DECLARATION_NOT_FOUND,
  type EntrySurface,
} from "./api-surface/extract.ts";
import { joinRepo, readFromPackage } from "./paths.ts";

export { type ParsedBarrel, parseBarrel, type ReexportRef } from "./api-surface/barrel.ts";
export {
  collectDeprecations,
  collectStability,
  type ModuleStability,
  type Tier,
} from "./api-surface/doc-tags.ts";
export {
  declaredNameOf,
  normalizeEol,
  splitTopLevelStatements,
  stripComments,
} from "./api-surface/dts-text.ts";
export {
  buildSurface,
  collectEntryPoints,
  DECLARATION_NOT_FOUND,
  type EntryPoint,
  type EntrySurface,
  type ReadFile,
  resolveSpecifier,
  type SurfaceExport,
} from "./api-surface/extract.ts";

/** Where the committed baseline lives, relative to the repo root. */
export const GOLDEN_PATH = "docs/api-surface.md";

export function renderSurface(surfaces: EntrySurface[]): string {
  const lines: string[] = [
    "# Public API surface",
    "",
    "<!-- GENERATED FILE — do not edit by hand.",
    "     Regenerate with `bun run build && bun run api:surface`.",
    "     A diff in this file is a change to the published contract and must carry the",
    "     matching semver bump — see docs/ROADMAP.md#7-versioning--compatibility. -->",
    "",
    "Every export of every `exports` entry point in `package.json`, as emitted to `dist/`.",
    "",
  ];

  for (const surface of surfaces) {
    lines.push(`## \`${surface.label}\``, "");

    if (surface.exports.length === 0) {
      lines.push("_No exports._", "");
      continue;
    }

    lines.push(`${surface.exports.length} exports.`, "");

    for (const entry of surface.exports) {
      lines.push(`### \`${entry.name}\`${entry.typeOnly ? " *(type-only)*" : ""}`, "");

      if (entry.deprecated !== null) {
        lines.push(
          entry.deprecated === "" ? "**Deprecated**" : `**Deprecated:** ${entry.deprecated}`,
          "",
        );
      }

      lines.push(`**Stability:** ${entry.stability}`, "");

      lines.push(`From \`${entry.source}\`.`, "", "```ts", entry.declaration, "```", "");
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

if (import.meta.main) {
  // Anchor every path to the repo root so the command works from any cwd. Only the
  // I/O boundary is absolute — the pure functions keep operating on repo-relative
  // paths, so nothing machine-specific can reach the golden file.
  const surfaces = buildSurface(
    collectEntryPoints(readFromPackage("package.json")),
    readFromPackage,
  );

  // An empty entry point means the extractor is broken, not that the surface shrank.
  // Writing that baseline would make the guard pass vacuously from then on — the one
  // failure mode that would leave CI green while guarding nothing.
  const empty = surfaces.filter((surface) => surface.exports.length === 0);
  if (empty.length > 0) {
    throw new Error(
      `refusing to write ${GOLDEN_PATH}: extracted zero exports for ` +
        `${empty.map((surface) => surface.label).join(", ")}. Fix the extractor first.`,
    );
  }

  // A sentinel baked into the committed baseline would silently unguard that export's
  // signature forever after: `buildSurface` degrades to DECLARATION_NOT_FOUND for a
  // re-export chain it cannot follow (e.g. an entry point re-exporting a name that
  // another entry point's barrel itself only re-exports, rather than declares), instead
  // of throwing — so re-baselining after a CI failure would otherwise freeze the
  // placeholder in rather than surfacing the gap.
  const unresolved = surfaces.flatMap((surface) =>
    surface.exports
      .filter((entry) => entry.declaration === DECLARATION_NOT_FOUND)
      .map((entry) => `${surface.label} -> ${entry.name} (from "${entry.source}")`),
  );
  if (unresolved.length > 0) {
    throw new Error(
      `refusing to write ${GOLDEN_PATH}: could not resolve the declaration for:\n` +
        `${unresolved.map((line) => `  ${line}`).join("\n")}\n` +
        "This extractor does not follow a re-export chain more than one hop. Re-export " +
        "the underlying declaration directly, or extend scripts/api-surface.ts deliberately " +
        "— never re-baseline over a placeholder.",
    );
  }

  writeFileSync(joinRepo(GOLDEN_PATH), renderSurface(surfaces), "utf8");
  const total = surfaces.reduce((sum, surface) => sum + surface.exports.length, 0);
  process.stdout.write(
    `wrote ${GOLDEN_PATH} — ${total} exports across ${surfaces.length} entry points\n`,
  );
}
