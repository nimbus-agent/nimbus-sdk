"""What only the source text of `src/nimbus_sdk/` can answer: alias and annotation
text, and which module defines each published name.
"""

from __future__ import annotations

import ast
from collections.abc import Iterator
from pathlib import Path
from typing import NamedTuple

#: The repository root. This file sits at
#: `<repo>/sdks/python/scripts/surface_snapshot`, so four parents up. Resolved once here
#: rather than as a relative path scattered through the file —
#: `src/nimbus_sdk/spec.py` uses the same `parents[N]` idiom for the same reason.
REPO_ROOT = Path(__file__).resolve().parents[4]


#: Where the package's source lives, for the alias scan below.
_SRC = REPO_ROOT / "sdks" / "python" / "src" / "nimbus_sdk"


def _parsed_modules() -> Iterator[tuple[Path, ast.Module]]:
    """Every module under ``src/nimbus_sdk/``, parsed, in a stable order."""
    for path in sorted(_SRC.rglob("*.py")):
        yield path, ast.parse(path.read_text(encoding="utf-8"))


def alias_sources() -> dict[str, str]:
    """Map every module-level ``NAME = <expr>`` under ``src/nimbus_sdk/`` to its source
    text.

    Read from the SOURCE rather than from the runtime object, and this is the one place
    that departs from the import-don't-parse rule in `api_surface.py`'s docstring. It
    has to:

    `from __future__ import annotations` keeps *annotations* as written, which is what
    makes function signatures render identically on 3.11 and 3.14. It does nothing for a
    module-level assignment like ``HelloResult = HelloOk | HelloRefused``, which IS
    evaluated — and the resulting object's repr is both verbose and version-dependent.
    Measured on 3.14.6, ``Callable[[object], Sequence[str | None] | None]`` reprs as
    ``collections.abc.Callable[[object], collections.abc.Sequence[str | None] | None]``,
    and a union alias reprs with fully-qualified module paths.

    Recording the written text keeps the snapshot stable by construction and keeps the
    file readable. `ast.unparse` normalises whitespace, so a reformatting of the source
    does not churn the snapshot either.

    PEP 695 (``type HelloResult = HelloOk | HelloRefused``) produces an
    ``ast.TypeAlias`` node rather than an ``ast.Assign``, and would need a second
    branch here. It cannot appear yet: ``requires-python = ">=3.11"`` and ruff's
    ``target-version = "py311"``, while PEP 695 is 3.12 syntax — a SyntaxError on the
    supported floor. Recorded so whoever raises that floor knows this is one of the
    places that has to move.
    """
    sources: dict[str, str] = {}
    for _, tree in _parsed_modules():
        for node in tree.body:  # module level only — nested assignments are not surface
            if not isinstance(node, ast.Assign) or len(node.targets) != 1:
                continue
            target = node.targets[0]
            if not isinstance(target, ast.Name):
                continue
            sources[target.id] = ast.unparse(node.value)
    return sources


def annotation_sources() -> dict[str, str]:
    """Map every module-level ``NAME: <annotation>`` under ``src/nimbus_sdk/`` to its
    text.

    The spec renders data as "the annotation where one exists, otherwise the runtime
    type", and this supplies the first half. It matters: ``CONTRACT_VERSIONS`` is
    declared ``tuple[str, ...]`` and its runtime type is merely ``tuple`` — the
    annotation is the surface a consumer reads, and the bare type is what a snapshot
    would record if it asked the object instead of the source.

    Read from source for the same reason ``alias_sources`` is: an ``ast.AnnAssign`` is
    not an annotation the ``from __future__`` pragma preserves for us at the module
    level in any form we can reach from the re-exporting root, and the written text is
    stable.
    """
    sources: dict[str, str] = {}
    for _, tree in _parsed_modules():
        for node in tree.body:
            if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
                sources[node.target.id] = ast.unparse(node.annotation)
    return sources


#: Module-level names that declare metadata ABOUT a module rather than defining
#: something the module exports. Every tagged module repeats `__stability__` and every
#: barrel (plus `transport.py`) repeats `__all__`, so admitting either to the collision
#: check below would make a legitimate, module-local declaration look like two modules
#: fighting over one name. `stability_of` never reaches either through
#: `defining_modules` — it reads both straight off the imported module object.
_MODULE_METADATA_NAMES = frozenset(
    {"__all__", "__stability__", "__stability_overrides__"}
)


#: AST nodes that DEFINE a name at module level. `ast.ImportFrom` is deliberately
#: absent: an import is a re-export, and every published root is a re-export barrel.
_DEFINITION_NODES = (
    ast.FunctionDef,
    ast.AsyncFunctionDef,
    ast.ClassDef,
    ast.Assign,
    ast.AnnAssign,
)


#: Blocks whose bodies are still module scope. A name bound inside one is as published
#: as any other — `nimbus_sdk/__init__.py` defines `__version__`, which IS in `__all__`,
#: inside a try/except that falls back to "0.0.0+unknown" for an uninstalled source
#: tree. Walking only `tree.body` misses it and reports it as having no defining module.
_SCOPED_BLOCKS = (ast.If, ast.Try, ast.With)


def _dotted(path: Path) -> str:
    """`src/nimbus_sdk/ipc/hello.py` -> `nimbus_sdk.ipc.hello`; a package -> its dir."""
    relative = path.relative_to(_SRC.parent).with_suffix("")
    parts = list(relative.parts)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def _module_scope(body: list[ast.stmt]) -> Iterator[ast.stmt]:
    """Every definition node at module scope, descending through conditional blocks.

    A definition inside ``if``/``try``/``with`` at module level is still module scope —
    it binds a name the module exports. It is NOT nested scope: a ``def`` or ``class``
    body introduces its own scope and is deliberately not descended into, so a method
    named like an export cannot shadow it.

    Binding the same name twice in one module is fine and expected: the try/except that
    defines ``__version__`` binds it in both arms. The caller's collision check only
    fires across DIFFERENT modules.
    """
    for node in body:
        if isinstance(node, _DEFINITION_NODES):
            yield node
        elif isinstance(node, _SCOPED_BLOCKS):
            yield from _module_scope(node.body)
            yield from _module_scope(getattr(node, "orelse", []))
            yield from _module_scope(getattr(node, "finalbody", []))
            for handler in getattr(node, "handlers", []):
                yield from _module_scope(handler.body)


def _bound_names(node: ast.stmt) -> list[str]:
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
        return [node.name]
    if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
        return [node.target.id]
    if isinstance(node, ast.Assign):
        return [t.id for t in node.targets if isinstance(t, ast.Name)]
    return []


class Defining(NamedTuple):
    """Where a published name is defined.

    ``module`` is the dotted path the tier resolver imports to read ``__stability__``.
    ``claim_key`` is the same file spelled the way a documentation page claims it —
    source-root-relative, extension stripped. Both come from one walk because they are
    two readings of the same file, and re-walking to get the second invites them to
    disagree.
    """

    module: str
    claim_key: str


def _claim_key(path: Path) -> str:
    """`src/nimbus_sdk/ipc/hello.py` -> `ipc/hello`; the root barrel -> `__init__`.

    Derived from the path rather than from ``_dotted``, which collapses a package's
    ``__init__.py`` onto the package name and so cannot distinguish ``ipc/__init__.py``
    from a hypothetical ``ipc.py``.
    """
    return path.relative_to(_SRC).with_suffix("").as_posix()


def defining_modules() -> dict[str, Defining]:
    """Map each module-level name under ``src/nimbus_sdk/`` to the module DEFINING it.

    The second departure from that import-don't-parse rule, and narrower than
    the first. That rule exists so rendered *signatures* match what a consumer imports.
    Where a name is defined is not a signature — it is a static fact about the source,
    and the source is the only place it is written down.

    It cannot be answered at runtime. Only classes and functions carry ``__module__``;
    four of the thirteen names in ``nimbus_sdk.__all__`` are plain values that do not
    (``CONTRACT_HANDSHAKE_EXIT``, ``CONTRACT_VERSIONS``, ``CONTRACT_VERSION_PATTERN``,
    ``__version__``), and constants are a deliberate part of this surface. Searching
    submodules' ``__all__`` fails too: only 5 of the 20 files declare one, and four of
    those five are re-export barrels.
    """
    found: dict[str, Defining] = {}
    for path, tree in _parsed_modules():
        module = _dotted(path)
        for node in _module_scope(tree.body):
            for name in _bound_names(node):
                if name.startswith("_") and not name.startswith("__"):
                    continue
                if name in _MODULE_METADATA_NAMES:
                    # Meta, not an export: every barrel declares its own `__all__`
                    # (the three sub-barrels plus `nimbus_sdk/__init__.py` — four
                    # files, not `transport.py`, which only mentions `__all__` in a
                    # comment), and every tagged module its own `__stability__` —
                    # legitimately repeated, module-local declarations, not names any
                    # `__all__` ever lists. Treating them like ordinary bindings would
                    # raise a cross-module collision on a name `stability_of` never
                    # looks up through `found` in the first place — it reads
                    # `__stability__`/`__stability_overrides__` straight off the
                    # imported module object. `__version__` needs no equivalent guard:
                    # it is bound twice, but both bindings are in the SAME module (a
                    # try/except), which the collision check already tolerates.
                    continue
                previous = found.get(name)
                if previous is not None and previous.module != module:
                    raise RuntimeError(
                        f'"{name}" is defined in both {previous.module} and {module}.\n'
                        "The tier resolver requires each published name to have "
                        "exactly one defining module.\n"
                        f"Fix: rename or remove one of the two `{name}` bindings "
                        "so only one module defines it, then re-run "
                        "`python scripts/api_surface.py`.\n"
                        "See docs/rfcs/0015-tiered-stability.md."
                    )
                found[name] = Defining(module=module, claim_key=_claim_key(path))
    return found
