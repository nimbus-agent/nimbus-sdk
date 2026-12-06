import { readFileSync, realpathSync } from "node:fs";
import { trim } from "./internal/whitespace.js";

/**
 * Channels a Nimbus binary can be distributed through. When Nimbus runs from a
 * package-manager install, the self-updater steps aside so the package manager
 * owns updates.
 *
 * @moduleStability frozen
 *
 * Lives in the SDK so the gateway and CLI share one copy: the `cli` package
 * reaches the gateway over IPC only (no source imports), so a shared pure helper
 * must live in a package both may depend on — the same pattern the manifest
 * signer uses.
 */
export type DistributionChannel =
  | "homebrew"
  | "scoop"
  | "winget"
  | "apt"
  | "yum"
  | "msi"
  | "pkg"
  | "desktop";

const KNOWN_CHANNELS = new Set<DistributionChannel>([
  "homebrew",
  "scoop",
  "winget",
  "apt",
  "yum",
  "msi",
  "pkg",
  "desktop",
] satisfies readonly DistributionChannel[]);

export interface ResolveChannelOptions {
  /** Defaults to `process.env`. */
  env?: Record<string, string | undefined>;
  /** Defaults to `process.execPath`. */
  execPath?: string;
  /**
   * Resolves symlinks so a package manager's real install path (e.g. Homebrew's
   * Cellar) is inspected rather than the `bin` symlink that launched the process.
   * Injectable for tests; defaults to `realpathSync`.
   *
   * May throw: a resolver that fails yields the input path unchanged, and that is handled
   * here rather than expected of the function — so an injected resolver gets the same
   * guarantee the default one does.
   */
  realpath?: (p: string) => string;
  /**
   * Reads a `nimbus-channel` marker file; returns `null` when absent or unreadable. A throw is
   * treated as `null`. Defaults to `readFileSync(p, "utf8")` with any error mapped to `null`.
   */
  readFile?: (path: string) => string | null;
  /** Selects path semantics for marker lookup. Defaults to `process.platform`. */
  platform?: NodeJS.Platform;
}

/** Name of the marker file a desktop bundle ships beside (or, on macOS, in Resources next to) the binary. */
export const CHANNEL_MARKER_FILENAME = "nimbus-channel";

/**
 * §3.1: a resolver that fails yields the input path unchanged.
 *
 * Wrapped at the point of USE rather than inside the default resolver, because the
 * guarantee has to hold for an *injected* resolver too — and a conformance corpus
 * necessarily injects one. It previously lived inside a `safeRealpath` wrapper around the
 * DEFAULT resolver, so the guarantee held in production and failed for every caller who
 * supplied their own; no test caught that, because none injected a throwing resolver.
 *
 * Failing soft is the right behaviour rather than merely the lenient one: a binary whose
 * path cannot be resolved very often still carries the tell-tale segment, so using the
 * unresolved path strictly increases the number of correct answers.
 */
function resolveSafely(execPath: string, realpath: (p: string) => string): string {
  try {
    return realpath(execPath);
  } catch {
    return execPath;
  }
}

function fromEnv(env: Record<string, string | undefined>): DistributionChannel | null {
  const raw = env["NIMBUS_DISTRIBUTION_CHANNEL"];
  if (raw && KNOWN_CHANNELS.has(raw as DistributionChannel)) {
    return raw as DistributionChannel;
  }
  return null;
}

function defaultReadFile(p: string): string | null {
  try {
    return readFileSync(p, "utf8");
  } catch {
    return null;
  }
}

/** U+FEFF, written as a named constant so the invisible character never sits in source. */
const BOM = String.fromCharCode(0xfeff);

function readMarker(
  file: string,
  readFile: (p: string) => string | null,
): DistributionChannel | null {
  let raw: string | null;
  try {
    raw = readFile(file);
  } catch {
    return null;
  }
  if (raw === null) return null;
  const value = trim(raw.startsWith(BOM) ? raw.slice(1) : raw);
  return KNOWN_CHANNELS.has(value as DistributionChannel) ? (value as DistributionChannel) : null;
}

// §6.1's path operations, written out rather than taken from `node:path`: Node's `join`
// normalises (`..`, doubled and forward separators) and its `dirname` has its own
// trailing-separator rules, so the three bindings would answer differently for the same
// path. These are the lexical rules the spec states, identical in Go and Python.
const isSep = (c: string | undefined, win: boolean): boolean => c === "/" || (win && c === "\\");

/** Length of the root: `C:\` or a leading separator on win32, a leading `/` on POSIX, else 0. */
function rootLength(p: string, win: boolean): number {
  if (win && /^[A-Za-z]:/.test(p) && isSep(p[2], win)) return 3;
  return isSep(p[0], win) ? 1 : 0;
}

function isAbsolutePath(p: string, win: boolean): boolean {
  return rootLength(p, win) > 0;
}

function dirName(p: string, win: boolean): string {
  const root = rootLength(p, win);
  let end = p.length;
  while (end > root && isSep(p[end - 1], win)) end--;
  let i = end - 1;
  while (i >= root && !isSep(p[i], win)) i--;
  if (i < root) return root > 0 ? p.slice(0, root) : ".";
  while (i > root && isSep(p[i - 1], win)) i--;
  return p.slice(0, i);
}

function joinPath(dir: string, name: string, win: boolean): string {
  if (isSep(dir[dir.length - 1], win)) return dir + name;
  return dir + (win ? "\\" : "/") + name;
}

/**
 * Marker lookup, in order: `<NIMBUS_SIDECAR_DIR>/nimbus-channel` (non-empty, absolute),
 * `<dir of resolved execPath>/nimbus-channel`, and on darwin inside a `.app/Contents/MacOS`
 * directory `<dir>/../Resources/nimbus-channel`.
 */
function fromMarker(
  env: Record<string, string | undefined>,
  execPath: string,
  realpath: (p: string) => string,
  readFile: (p: string) => string | null,
  platform: NodeJS.Platform,
): DistributionChannel | null {
  const win = platform === "win32";
  const candidates: string[] = [];
  const sidecar = env["NIMBUS_SIDECAR_DIR"];
  if (sidecar && isAbsolutePath(sidecar, win)) {
    candidates.push(joinPath(sidecar, CHANNEL_MARKER_FILENAME, win));
  }
  const dir = dirName(resolveSafely(execPath, realpath), win);
  candidates.push(joinPath(dir, CHANNEL_MARKER_FILENAME, win));
  if (platform === "darwin" && dir.endsWith(".app/Contents/MacOS")) {
    const resources = joinPath(dirName(dir, false), "Resources", false);
    candidates.push(joinPath(resources, CHANNEL_MARKER_FILENAME, false));
  }
  for (const file of candidates) {
    const found = readMarker(file, readFile);
    if (found) return found;
  }
  return null;
}

function fromPath(execPath: string, realpath: (p: string) => string): DistributionChannel | null {
  // Resolve symlinks first: package managers expose the binary via a symlink whose
  // own path may not contain the tell-tale Cellar/apps segment.
  const resolved = resolveSafely(execPath, realpath);
  const p = resolved.replaceAll("\\", "/").toLowerCase();
  // Homebrew: macOS `/opt/homebrew/Cellar/...` or `/usr/local/Cellar/...`,
  // Linuxbrew `/home/linuxbrew/.linuxbrew/...`.
  if (p.includes("/cellar/") || p.includes("/.linuxbrew/")) {
    return "homebrew";
  }
  // Scoop: `~/scoop/apps/<app>/...`.
  if (p.includes("/scoop/apps/")) {
    return "scoop";
  }
  return null;
}

/**
 * Resolve the distribution channel this binary was installed through, or `null`
 * for a plain/direct-download install (where the self-updater stays enabled).
 * Precedence: the `NIMBUS_DISTRIBUTION_CHANNEL` env marker, then a `nimbus-channel`
 * marker file, then path heuristics; an unknown marker value is ignored.
 */
export function resolveDistributionChannel(
  opts: ResolveChannelOptions = {},
): DistributionChannel | null {
  const env = opts.env ?? process.env;
  const execPath = opts.execPath ?? process.execPath;
  const realpath = opts.realpath ?? realpathSync;
  const readFile = opts.readFile ?? defaultReadFile;
  const platform = opts.platform ?? process.platform;
  return (
    fromEnv(env) ??
    fromMarker(env, execPath, realpath, readFile, platform) ??
    fromPath(execPath, realpath)
  );
}

/** Human-facing upgrade hint per channel, used by `nimbus update`. */
export function channelUpgradeHint(channel: DistributionChannel): string {
  switch (channel) {
    case "homebrew":
      return "Installed via Homebrew — run 'brew upgrade nimbus' to update.";
    case "scoop":
      return "Installed via Scoop — run 'scoop update nimbus' to update.";
    case "winget":
      return "Installed via winget — run 'winget upgrade NimbusAgent.Nimbus' to update.";
    case "apt":
      return "Installed via apt — run 'sudo apt update && sudo apt upgrade nimbus' to update.";
    case "yum":
      return "Installed via dnf/yum — run 'sudo dnf upgrade nimbus' to update.";
    case "msi":
      return "Installed via the Windows installer — download the latest .msi from the releases page.";
    case "pkg":
      return "Installed via the macOS installer — download the latest .pkg from the releases page.";
    case "desktop":
      return "Installed with the Nimbus desktop app — updates come through the app.";
  }
}
