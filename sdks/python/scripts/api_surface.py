"""Render `nimbus_sdk`'s published surface as Markdown.

The Python half of what `docs/api-surface.md` does for TypeScript and
`docs/api-surface-go.md` for Go: a committed snapshot, so an unrecorded change to the
published surface fails CI instead of shipping. `docs/api-surface.md`'s own header
states the rule this serves — "A diff in this file is a change to the published
contract and must carry the matching semver bump."

It works by IMPORTING each root and reading `__all__`, rather than parsing the source.
That is deliberate: `connector_kit/__init__.py` re-exports 27 names drawn from six
modules, and a static parser would have to resolve those chains by hand to reconstruct
what a consumer sees. Importing asks the import system, which already knows.

The cost is that this reports the INSTALLED copy, so run `python -m pip install -e .`
from `sdks/python/` first — the same standing instruction `spec_root()` already carries.
"""

from __future__ import annotations

from surface_snapshot.classes import _render_class
from surface_snapshot.exports import Export, Kind, collect
from surface_snapshot.signatures import _signature
from surface_snapshot.sources import (
    REPO_ROOT,
    alias_sources,
    annotation_sources,
    defining_modules,
)
from surface_snapshot.stability import stability_of

__all__ = [
    "IMPORT_ROOTS",
    "OUTPUT_PATH",
    "REPO_ROOT",
    "Export",
    "Kind",
    "alias_sources",
    "annotation_sources",
    "collect",
    "defining_modules",
    "render",
    "render_export",
    "stability_of",
]

#: The published import roots. `docs/contributing/python-surface.md` describes each one.
#: The IPC, diagnostics and connector-kit names are deliberately NOT re-exported from
#: `nimbus_sdk` — the split mirrors the TypeScript `exports` map, and hoisting them
#: would erase it.
IMPORT_ROOTS: tuple[str, ...] = (
    "nimbus_sdk",
    "nimbus_sdk.ipc",
    "nimbus_sdk.diagnostics",
    "nimbus_sdk.connector_kit",
    "nimbus_sdk.data_profile",
    "nimbus_sdk.distribution_channel",
    "nimbus_sdk.icalendar",
    "nimbus_sdk.jmap_fastmail",
    "nimbus_sdk.signing",
)


def render_export(
    export: Export, aliases: dict[str, str], annotations: dict[str, str]
) -> list[str]:
    """The Markdown bullet lines for one export.

    A list because a class renders as several lines — its own bullet plus one per
    member. The tier is appended to the FIRST line only — the export's own bullet, not
    its members' — as `` — **tier**`` (an em dash, a single space either side, the tier
    wrapped in double asterisks). That exact shape is a hard contract: a later gate
    parses it with a regex, and a different separator makes it parse zero entries and
    silently pass everything.

    The defining file follows the tier, in the same hard-contract shape: `` — from
    `key` ``, backtick-delimited so the guard's pattern can terminate it. It must not
    precede the tier — the guard keys a bullet by the declaration text, so anything
    inserted before the tier changes every key.
    """
    if export.kind is Kind.FUNCTION:
        lines = [f"- `{_signature(export.name, export.obj)}`"]
    elif export.kind is Kind.ALIAS:
        source = aliases.get(export.name)
        if source is None:
            raise RuntimeError(
                f"no source text for alias {export.name}; "
                "it is not a module-level assignment under src/nimbus_sdk/"
            )
        lines = [f"- `{export.name} = {source}`"]
    elif export.kind is Kind.CLASS:
        lines = _render_class(export)
    else:
        # The annotation where one exists, otherwise the runtime type. CONTRACT_VERSIONS
        # is declared `tuple[str, ...]` and its runtime type is merely `tuple`; the
        # declaration is what a consumer reads.
        declared = annotations.get(export.name)
        lines = [f"- `{export.name}: {declared or type(export.obj).__name__}`"]
    lines[0] = f"{lines[0]} — **{export.stability}** — from `{export.claim_key}`"
    return lines


#: Where the snapshot lives, beside `api-surface.md` and `api-surface-go.md`.
OUTPUT_PATH = REPO_ROOT / "docs" / "api-surface-python.md"


_HEADER = """# Python public API surface

<!-- GENERATED FILE — do not edit by hand.
     Regenerate with `python scripts/api_surface.py` from `sdks/python/`,
     after `python -m pip install -e .`.
     A diff in this file is a change to the published contract and
     must carry the matching semver bump — see
     docs/ROADMAP.md#7-versioning--compatibility. -->

Every name in the `__all__` of every published import root of `nimbus-dev-sdk`, as the
installed package exposes it.

Annotations appear as the compiler preserves them: every module under
`src/nimbus_sdk/` carries `from __future__ import annotations`, so an annotation is
stored and re-rendered as unparsed source rather than evaluated. That normalises the
spelling — `Literal["text"]` is recorded as `Literal['text']` — and the normalisation is
exactly why this file renders identically on every supported Python version. Type
aliases are recorded from their source text for the same reason — their runtime `repr`
is both verbose and version-dependent.

Two things are recorded as present without being recorded as valued, and neither
absence is an oversight:

- **`= ...` means the parameter has a default whose value is not recorded** — the way a
  `.pyi` stub spells it. A default can be a live runtime object whose `repr` carries
  secrets: `require_env`'s `env` defaults to `os.environ`, and rendering that would
  write the whole process environment into this published file.
- **A constant's value is not recorded.** `CONTRACT_VERSIONS: tuple[str, ...]` renders
  identically whether it holds `("1",)` or `("1", "2")`, so a change to what a
  published constant holds does not diff here.

Docstrings are not recorded, matching `api-surface.md` and `api-surface-go.md`: a
reworded docstring is not a change to the surface.
"""


def render() -> str:
    """The whole document."""
    aliases = alias_sources()
    annotations = annotation_sources()
    parts = [_HEADER]
    for root in IMPORT_ROOTS:
        exports = collect(root)
        parts.append(f"\n## `{root}`\n\n{len(exports)} exports.\n\n")
        lines: list[str] = []
        for export in exports:
            lines.extend(render_export(export, aliases, annotations))
        parts.append("\n".join(lines) + "\n")
    return "".join(parts)


if __name__ == "__main__":
    OUTPUT_PATH.write_text(render(), encoding="utf-8")
    print(f"wrote {OUTPUT_PATH.relative_to(REPO_ROOT)}")
