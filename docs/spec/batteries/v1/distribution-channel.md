# Nimbus distribution-channel battery contract v1

**Status:** normative. **Contract version:** `v1`.

This document specifies the `distribution-channel` battery: how a Nimbus binary determines
which package manager installed it, and what it tells the user about upgrading. When the
answer is a package manager, the self-updater steps aside so that the package manager owns
updates.

Read [`./README.md`](./README.md) first — its rules §R1–§R7 apply here and are not repeated.
The key words MUST, MUST NOT, SHOULD, SHOULD NOT, and MAY are to be interpreted as described
in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

The TypeScript reference implementation is
[`sdks/typescript/src/distribution-channel.ts`](https://github.com/nimbus-agent/nimbus-sdk/tree/main/sdks/typescript/src/distribution-channel.ts),
published from the `.` entry point. The executable form of this document is the corpus at
[`../../conformance/v1/distribution-channel/`](../../conformance/v1/distribution-channel/).
Where prose and corpus appear to disagree, the corpus is the tiebreaker.

The `desktop` channel and the `nimbus-channel` marker file (§6) are decided in
[RFC-0022](../../../rfcs/0022-desktop-distribution-channel.md).

## §1 Scope, and the injected inputs

Two functions and one closed set.

```
DistributionChannel = "homebrew" | "scoop" | "winget" | "apt" | "yum" | "msi" | "pkg" | "desktop"

resolveDistributionChannel(options)  -> DistributionChannel | null
channelUpgradeHint(channel)          -> string
```

`resolveDistributionChannel` is the §R1 case. It reads five things about the running
process, and a conformant binding MUST make all five injectable:

| Input | Default in the reference | Injected as |
|---|---|---|
| the environment | `process.env` | a string-to-string map |
| the running executable's path | `process.execPath` | a string |
| symlink resolution | `realpathSync` | a function from path to path |
| reading a marker file (§6) | `readFileSync` | a function from path to text, or an absence |
| the platform | `process.platform` | one of `linux`, `darwin`, `win32` |

A binding MUST NOT reach the real environment, the real executable path, or the real
filesystem when all five are supplied. This is what makes the function's whole specified
behaviour reachable from a conformance case: a case supplies a realpath **map** and a marker-file
**map** rather than a filesystem, and the binding consults them.

The channel set is closed. A binding MUST NOT accept, resolve to, or emit a hint for any
value outside the eight above.

## §2 The environment marker takes precedence

`resolveDistributionChannel` consults the environment first, and its answer wins outright
over §6 and §3.

The variable is **`NIMBUS_DISTRIBUTION_CHANNEL`**. Its value is compared against the eight
channel names by exact string equality — no trimming, no case folding, no aliasing. `apt`
matches; `APT`, ` apt` and `apt-get` do not.

- A value equal to one of the eight resolves to that channel, and §6 and §3 are not consulted.
- **A value that is not one of the eight is ignored**, and resolution falls through to §6. It
  is not an error, and it does not resolve to an absence on its own.
- An absent or empty value falls through to §6.

The ignore rule matters: an operator who sets the variable to `brew` has not disabled channel
detection, they have merely failed to set it, and the path heuristics still run.

## §3 Path heuristics

If §2 and §6 produced nothing, the executable path is examined.

1. **Resolve symlinks first.** The injected realpath function is applied to the executable
   path, and every subsequent step operates on its result. This step is not optional: package
   managers expose a binary through a symlink in a `bin` directory whose own path carries
   none of the segments below, so a binding that skips it resolves Homebrew installs to an
   absence.
2. **Normalise.** Every backslash becomes a forward slash, and the whole path is lowercased.
   This is what makes the segment tests below work identically on Windows and POSIX paths.
3. **Test in order**, first match wins:
   - a path containing `/cellar/` or `/.linuxbrew/` resolves to `homebrew`;
   - a path containing `/scoop/apps/` resolves to `scoop`;
   - anything else resolves to an **absence** (§R6).

`/cellar/` covers macOS Homebrew at `/opt/homebrew/Cellar/…` and `/usr/local/Cellar/…`;
`/.linuxbrew/` covers Linuxbrew at `/home/linuxbrew/.linuxbrew/…`. Both are matched
post-lowercasing, which is why the literal is `cellar` and not `Cellar`.

### §3.1 A realpath that fails yields the input unchanged

If symlink resolution fails — the path does not exist, permission is denied, the platform
does not support the call — the **input path is used unchanged** and resolution continues.
The failure MUST NOT propagate to the caller and MUST NOT resolve to an absence on its own.

A binary whose path cannot be resolved is still very often a binary whose path already
carries the tell-tale segment, so failing soft here strictly increases the number of correct
answers.

### §3.2 Only two of the eight channels are path-detectable

`homebrew` and `scoop` are reachable from §3. `winget`, `apt`, `yum`, `msi`, `pkg` and
`desktop` are reachable **only** through §2's environment marker or §6's marker file, never
through path heuristics — their installers place binaries at paths with no distinguishing
segment.

This is specified rather than incidental: a binding MUST NOT add heuristics for the other
six. A new heuristic would make two bindings answer differently for the same path, which is
precisely what this document exists to prevent. Adding one is a change to this section.

## §4 Upgrade hints

`channelUpgradeHint(channel)` returns advice for a user whose Nimbus was installed through
that channel. Per §R5 these are **contract text**: a binding that returns the right meaning in
different words does not conform, and the conformance corpus asserts all eight as literals.

| Channel | Exact return value |
|---|---|
| `homebrew` | `Installed via Homebrew — run 'brew upgrade nimbus' to update.` |
| `scoop` | `Installed via Scoop — run 'scoop update nimbus' to update.` |
| `winget` | `Installed via winget — run 'winget upgrade NimbusAgent.Nimbus' to update.` |
| `apt` | `Installed via apt — run 'sudo apt update && sudo apt upgrade nimbus' to update.` |
| `yum` | `Installed via dnf/yum — run 'sudo dnf upgrade nimbus' to update.` |
| `msi` | `Installed via the Windows installer — download the latest .msi from the releases page.` |
| `pkg` | `Installed via the macOS installer — download the latest .pkg from the releases page.` |
| `desktop` | `Installed with the Nimbus desktop app — updates come through the app.` |

Three details a binding will otherwise get wrong:

- The separator is an **em dash** (U+2014) surrounded by single spaces, not a hyphen.
- The quotes around commands are **ASCII apostrophes** (U+0027), not typographic quotes.
- `yum`'s text names **dnf/yum** and its command is `dnf`, not `yum`. The channel is named for
  the ecosystem; the advice names the tool people now use.

There is no hint for an absence. `channelUpgradeHint` is total over the eight channels and is
not called with `null`; a binding whose type system cannot express that MUST make the
unreachable case explicit rather than inventing an eighth string.

## §5 Composition

`resolveDistributionChannel` is §2, then §6, then §3, first answer wins:

```
resolve(env, execPath, realpath, readFile, platform) =
    fromEnv(env)                                            if it produced a channel
    otherwise fromMarker(env, realpath(execPath), readFile, platform)
                                                            if it produced a channel
    otherwise fromPath(realpath(execPath))
```

Both may produce an absence, and an absence from all three is an absence overall — the plain
direct-download install, which is the case where the self-updater stays enabled. That
absence is a normal, expected result and not a failure (§R6).

## §6 The `nimbus-channel` marker file

A bundle that ships Nimbus (the desktop app) cannot set an environment variable for the
processes it spawns from every launcher, so it ships a one-line text file named
**`nimbus-channel`** beside the binaries. The file's content names the channel.

**Reading a marker.** The binding calls the injected read function with a path. A result of
absence, or a failure of any kind (a throw, an error return), is an absent marker and falls
through to the next location. Otherwise the content is processed in order:

1. a single leading U+FEFF (byte order mark) is removed;
2. the result is trimmed with §R7's normative whitespace set (never the host's trim);
3. the result is compared by exact string equality against the eight channel names. A match
   resolves to that channel; **anything else is ignored** and the next location is tried, as
   §2 ignores an unrecognised value.

Because the content is validated against the closed set, a marker can name any of the eight
channels; it is not specific to `desktop`.

### §6.1 Locations, and path semantics

Candidate locations are tried in this order, and the first that yields a channel wins:

1. **`<NIMBUS_SIDECAR_DIR>/nimbus-channel`**, only when the environment's `NIMBUS_SIDECAR_DIR`
   is non-empty **and absolute**. A relative value is ignored, never resolved against the
   working directory. (On Linux a desktop package places resources in `/usr/lib/<product>/`,
   not beside the sidecars in `/usr/bin`, so its launchers set this variable.)
2. **`<dir>/nimbus-channel`**, where `<dir>` is the directory of the executable path after
   symlink resolution (§3 step 1, including §3.1's fallback to the unresolved path).
3. **`<parent of dir>/Resources/nimbus-channel`**, only when the platform is `darwin` **and**
   `<dir>` ends with the literal `.app/Contents/MacOS`. On any other platform, or for any
   other directory, this location is not consulted.

Path operations are lexical and exactly these; a binding MUST NOT delegate them to its
runtime's path library (whose `join` normalises and whose `isabs`/`dirname` vary by runtime
and version), and MUST NOT use the host's separators. A separator is `/` on every platform
and also `\` when the injected platform is `win32`. The join separator is `\` on `win32`
and `/` otherwise.

- **Root.** On `win32`, the root of a path is its first three characters when they are an
  ASCII letter, `:` and a separator; otherwise its first character when that is a separator;
  otherwise empty. On other platforms it is the first character when that is `/`, else empty.
- **Absolute.** A path is absolute if and only if its root is non-empty. So on `win32`
  `\foo`, `/foo` and `C:\foo` are absolute, and `C:foo` is not.
- **dirname.** Drop trailing separators, but never into the root. Then, if no separator
  remains after the root, the result is the root, or `.` when the root is empty. Otherwise cut
  the path before the last separator after the root and drop any trailing separators of what
  remains, again never into the root. So `/opt/nimbus/bin/` has directory `/opt/nimbus`,
  `/nimbus` has `/`, and `C:\nimbus.exe` has `C:\`.
- **join(dir, name).** Plain concatenation: `dir + name` when `dir` already ends with a
  separator, else `dir` + the join separator + `name`. Nothing is normalised: `..`, doubled
  separators and, on `win32`, forward slashes are kept exactly as written.

The `.app/Contents/MacOS` test and the `Resources` location use POSIX operations (the
platform is `darwin`). The marker's bytes are decoded as UTF-8; a read or decode failure is an
absent marker, and content that is not valid UTF-8 can never equal a channel name, so a
binding that substitutes replacement characters and one that rejects the file agree.
