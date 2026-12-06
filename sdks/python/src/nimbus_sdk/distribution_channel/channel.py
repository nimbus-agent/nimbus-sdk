"""Which package manager installed this binary, binding
``docs/spec/batteries/v1/distribution-channel.md``.

When Nimbus runs from a package-manager install, the self-updater steps aside so the
package manager owns updates. An absence is the plain direct-download install, where
the self-updater stays enabled -- a normal answer rather than a failure (preamble R6).
"""

from __future__ import annotations

import os
import sys
from collections.abc import Callable, Mapping
from typing import Literal

from nimbus_sdk._whitespace import trim as _trim

#: Frozen per RFC-0015's mechanical definition: backed by a normative document under
#: ``docs/spec/`` AND executed by a conformance-corpus guard. Both have held since the
#: corpus went green in all three bindings.
#:
#: Declared HERE rather than in ``__init__.py`` because ``api_surface.py`` resolves a
#: tier from the module that DEFINES each published name, not from the root that
#: re-exports it.
__stability__ = "frozen"

#: §1's closed set. A ``Literal`` rather than a ``str``, so ``mypy --strict`` rejects an
#: eighth value at the call site -- which is what "closed" has to mean in a typed
#: binding.
DistributionChannel = Literal[
    "homebrew", "scoop", "winget", "apt", "yum", "msi", "pkg", "desktop"
]

_KNOWN_CHANNELS: frozenset[str] = frozenset(
    {"homebrew", "scoop", "winget", "apt", "yum", "msi", "pkg", "desktop"}
)

#: §2's marker.
_ENV_VAR = "NIMBUS_DISTRIBUTION_CHANNEL"

#: §6.1: the directory searched first for the marker file.
_SIDECAR_ENV_VAR = "NIMBUS_SIDECAR_DIR"

#: §6: the marker file name.
MARKER_FILENAME = "nimbus-channel"

#: §4, verbatim. Contract text rather than merely its meaning: a binding returning the
#: right advice in different words does not conform. The separator is an em dash
#: (U+2014) and the quotes are ASCII apostrophes (U+0027); ``yum``'s text names dnf/yum
#: and its command is ``dnf``, because the channel is named for the ecosystem while the
#: advice names the tool people now use.
#:
#: Several are wrapped by implicit concatenation to fit the line limit. That does not
#: change a single byte of the value, which the conformance corpus asserts exactly.
_HINTS: dict[str, str] = {
    "homebrew": "Installed via Homebrew — run 'brew upgrade nimbus' to update.",
    "scoop": "Installed via Scoop — run 'scoop update nimbus' to update.",
    "winget": (
        "Installed via winget — run 'winget upgrade NimbusAgent.Nimbus' to update."
    ),
    "apt": (
        "Installed via apt — run 'sudo apt update && sudo apt upgrade nimbus' to "
        "update."
    ),
    "yum": "Installed via dnf/yum — run 'sudo dnf upgrade nimbus' to update.",
    "msi": (
        "Installed via the Windows installer — download the latest .msi from the "
        "releases page."
    ),
    "pkg": (
        "Installed via the macOS installer — download the latest .pkg from the "
        "releases page."
    ),
    "desktop": "Installed with the Nimbus desktop app — updates come through the app.",
}


def _from_env(env: Mapping[str, str]) -> DistributionChannel | None:
    """§2. The marker wins outright over §3, and an unrecognised value is IGNORED.

    Exact string equality: no trimming, no case folding, no aliasing. ``apt`` matches;
    ``APT``, ``" apt"`` and ``apt-get`` do not -- and none of them disables detection.
    An operator who set the variable to ``brew`` has failed to set it, not turned the
    path heuristics off.
    """
    raw = env.get(_ENV_VAR)
    if raw is not None and raw in _KNOWN_CHANNELS:
        return raw  # type: ignore[return-value]
    return None


def _resolve_safely(exec_path: str, realpath: Callable[[str], str]) -> str:
    """§3.1. A resolver that fails yields the input path unchanged.

    Caught here, at the point of use, so an INJECTED resolver gets the same guarantee
    the default one does. The TypeScript reference had this inside its default resolver
    only, and the conformance corpus is what found that.

    Failing soft is right rather than merely lenient: a binary whose path cannot be
    resolved very often still carries the tell-tale segment.
    """
    try:
        return realpath(exec_path)
    except (
        Exception
    ):  # §3.1: a resolver that fails, however, yields the input unchanged
        return exec_path


def _default_read_file(path: str) -> str | None:
    # ValueError covers UnicodeDecodeError: a marker that is not UTF-8 is an absent one
    # (§6.1), and could never have equalled a channel name anyway.
    try:
        with open(path, encoding="utf-8") as handle:
            return handle.read()
    except (OSError, ValueError):
        return None


def _read_marker(
    file: str, read_file: Callable[[str], str | None]
) -> DistributionChannel | None:
    """§6. Any failure to read, from any reader, is an absent marker; otherwise one
    leading U+FEFF is removed, the result trimmed with §R7's set, compared exactly."""
    try:
        raw = read_file(file)
    except Exception:  # §6: a failure of any kind is an absent marker
        return None
    if raw is None:
        return None
    value = _trim(raw.removeprefix("\ufeff"))
    if value in _KNOWN_CHANNELS:
        return value  # type: ignore[return-value]
    return None


def _is_sep(char: str, win: bool) -> bool:
    return char == "/" or (win and char == "\\")


def _root_length(path: str, win: bool) -> int:
    """§6.1's root: win32 ``X:`` plus a separator (3) or a leading separator (1); POSIX
    a leading ``/`` (1); else 0. Written out rather than ``ntpath.isabs``, which changed
    its answer for ``/foo`` between Python versions."""
    if (
        win
        and len(path) >= 3
        and path[0].isascii()
        and path[0].isalpha()
        and path[1] == ":"
        and _is_sep(path[2], win)
    ):
        return 3
    return 1 if path and _is_sep(path[0], win) else 0


def _is_absolute(path: str, win: bool) -> bool:
    return _root_length(path, win) > 0


def _dir_name(path: str, win: bool) -> str:
    """§6.1's dirname, lexical, with trailing separators dropped first."""
    root = _root_length(path, win)
    end = len(path)
    while end > root and _is_sep(path[end - 1], win):
        end -= 1
    i = end - 1
    while i >= root and not _is_sep(path[i], win):
        i -= 1
    if i < root:
        return path[:root] if root > 0 else "."
    while i > root and _is_sep(path[i - 1], win):
        i -= 1
    return path[:i]


def _join(directory: str, name: str, win: bool) -> str:
    """§6.1's join: plain concatenation, nothing normalised."""
    if directory and _is_sep(directory[-1], win):
        return directory + name
    return directory + ("\\" if win else "/") + name


def _from_marker(
    env: Mapping[str, str],
    exec_path: str,
    realpath: Callable[[str], str],
    read_file: Callable[[str], str | None],
    platform: str,
) -> DistributionChannel | None:
    """§6.1. Sidecar dir, then beside the resolved executable, then (darwin .app only)
    ``../Resources``. Path semantics follow the injected platform, never the host's."""
    win = platform == "win32"
    candidates: list[str] = []
    sidecar = env.get(_SIDECAR_ENV_VAR)
    if sidecar and _is_absolute(sidecar, win):
        candidates.append(_join(sidecar, MARKER_FILENAME, win))
    directory = _dir_name(_resolve_safely(exec_path, realpath), win)
    candidates.append(_join(directory, MARKER_FILENAME, win))
    if platform == "darwin" and directory.endswith(".app/Contents/MacOS"):
        resources = _join(_dir_name(directory, False), "Resources", False)
        candidates.append(_join(resources, MARKER_FILENAME, False))
    for file in candidates:
        found = _read_marker(file, read_file)
        if found is not None:
            return found
    return None


def _from_path(
    exec_path: str, realpath: Callable[[str], str]
) -> DistributionChannel | None:
    """§3. Resolve symlinks, normalise, then test segments in order."""
    resolved = _resolve_safely(exec_path, realpath)
    # Explicit replacement, NOT os.path.normpath or PurePath.as_posix: on POSIX a
    # backslash is an ordinary filename character, so both leave a Windows path
    # untouched and the segment test never matches. Both DO convert on Windows, so the
    # mistake passes on a developer's machine and fails in CI.
    normalised = resolved.replace("\\", "/").lower()
    if "/cellar/" in normalised or "/.linuxbrew/" in normalised:
        return "homebrew"
    if "/scoop/apps/" in normalised:
        return "scoop"
    # §3.2: only these two are path-detectable. A binding MUST NOT add a heuristic for
    # the other five -- a new one would make two bindings answer differently for one
    # path.
    return None


def resolve_distribution_channel(
    env: Mapping[str, str] | None = None,
    exec_path: str | None = None,
    realpath: Callable[[str], str] | None = None,
    read_file: Callable[[str], str | None] | None = None,
    platform: str | None = None,
) -> DistributionChannel | None:
    """§5. The environment marker, the marker file (§6), then the path heuristics.

    All three inputs are injectable (§R1). The defaults read the real process and are
    deliberately outside the conformance corpus: a case whose expected value is
    "whatever this host happens to be" would pin nothing.
    """
    resolved_env = os.environ if env is None else env
    resolved_exec = sys.executable if exec_path is None else exec_path
    resolved_realpath = os.path.realpath if realpath is None else realpath
    resolved_read = _default_read_file if read_file is None else read_file
    resolved_platform = sys.platform if platform is None else platform
    if resolved_platform.startswith("linux"):
        resolved_platform = "linux"
    # An explicit None check rather than ``or``: a channel is never the empty string
    # today, but ``or`` would fall through silently if one ever were, and precedence is
    # exactly what §5 is about.
    from_env = _from_env(resolved_env)
    if from_env is not None:
        return from_env
    from_marker = _from_marker(
        resolved_env, resolved_exec, resolved_realpath, resolved_read, resolved_platform
    )
    if from_marker is not None:
        return from_marker
    return _from_path(resolved_exec, resolved_realpath)


def channel_upgrade_hint(channel: DistributionChannel) -> str:
    """§4. The human-facing upgrade advice for a channel, as contract text."""
    return _HINTS[channel]
