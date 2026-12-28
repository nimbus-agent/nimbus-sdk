"""The Python API-surface gate, and the renderer beneath it.

`api_surface.py` lives in `scripts/`, which pytest puts on `sys.path` via the
`pythonpath` setting in `pyproject.toml` — the same route `test_gate_dist.py` uses to
import `gate_dist`. The import below is absolute for that reason; `scripts/` is not a
package.
"""

from __future__ import annotations

import ast
import inspect
import re
from pathlib import Path

from api_surface import (
    IMPORT_ROOTS,
    OUTPUT_PATH,
    REPO_ROOT,
    Kind,
    alias_sources,
    annotation_sources,
    collect,
    render,
)

#: Every export bullet, after this change, carries its defining file. Anchored at both
#: ends so a missing or malformed annotation fails rather than partially matching.
_EXPORT_BULLET = re.compile(
    r"^- `.+` — \*\*(?:frozen|stable|experimental)\*\* — from `[^`]+`$"
)


def test_every_import_root_is_collected() -> None:
    # The counts at the time of writing. Floors, not equalities: the surface grows, and
    # an exact pin here would make every new export a two-file edit. Zero is the failure
    # this guards against.
    minimums = {
        "nimbus_sdk": 13,
        "nimbus_sdk.ipc": 15,
        "nimbus_sdk.diagnostics": 12,
        "nimbus_sdk.connector_kit": 27,
        "nimbus_sdk.data_profile": 7,
        "nimbus_sdk.distribution_channel": 3,
        "nimbus_sdk.icalendar": 4,
        "nimbus_sdk.jmap_fastmail": 20,
        "nimbus_sdk.signing": 4,
    }
    for root in IMPORT_ROOTS:
        assert len(collect(root)) >= minimums[root], root


def test_exports_are_sorted_by_name() -> None:
    # `__all__` order is editorial; a reordering is not a surface change and must not
    # produce a diff.
    for root in IMPORT_ROOTS:
        names = [export.name for export in collect(root)]
        assert names == sorted(names), root


def test_each_kind_is_represented_in_the_real_surface() -> None:
    # If a classifier bug collapsed everything into one kind, the rendering tests
    # would still pass on their synthetic module. This holds the classifier to the
    # real package.
    kinds = {export.kind for root in IMPORT_ROOTS for export in collect(root)}
    assert kinds == {Kind.FUNCTION, Kind.CLASS, Kind.ALIAS, Kind.DATA}


def test_known_names_are_classified_correctly() -> None:
    by_name = {
        export.name: export.kind for export in collect("nimbus_sdk.connector_kit")
    }
    assert by_name["resolve_url_with_base"] is Kind.FUNCTION
    assert by_name["HttpStatusError"] is Kind.CLASS
    assert by_name["FieldExtractor"] is Kind.ALIAS
    assert by_name["TextResponse"] is Kind.CLASS

    contract = {export.name: export.kind for export in collect("nimbus_sdk")}
    assert contract["CONTRACT_VERSIONS"] is Kind.DATA
    assert contract["NegotiationOk"] is Kind.CLASS

    # spec_root is @lru_cache-decorated, so it is a functools._lru_cache_wrapper rather
    # than a function. inspect.isfunction and isbuiltin are both False for it; only
    # isroutine catches it. Without this it classified as DATA and would have rendered
    # as `spec_root: _lru_cache_wrapper` in the committed snapshot.
    assert contract["spec_root"] is Kind.FUNCTION


def test_every_callable_export_classifies_as_a_function() -> None:
    # The general form of the spec_root bug: any decorated callable whose wrapper is
    # not a plain function. Nothing exported may render as data while being callable.
    for root in IMPORT_ROOTS:
        for export in collect(root):
            if inspect.isroutine(export.obj):
                assert export.kind is Kind.FUNCTION, f"{root}.{export.name}"


def test_alias_sources_records_the_written_text() -> None:
    sources = alias_sources()
    # Exactly as written in connector_kit/search_filter.py — not the runtime repr,
    # which on 3.14 is `collections.abc.Callable[[object],
    # collections.abc.Sequence[...]]` and is not guaranteed identical on 3.11.
    assert sources["FieldExtractor"] == (
        "Callable[[object], Sequence[str | None] | None]"
    )
    assert sources["SearchFilter"] == "Callable[..., list[object]]"
    assert sources["HelloResult"] == "HelloOk | HelloRefused"


def test_annotation_sources_records_the_written_annotation() -> None:
    # CONTRACT_VERSIONS is declared `tuple[str, ...]`; its runtime type is merely
    # `tuple`. The annotation is the surface a consumer reads.
    assert annotation_sources()["CONTRACT_VERSIONS"] == "tuple[str, ...]"


def test_alias_sources_covers_every_alias_in_the_surface() -> None:
    # An alias the map misses would render with no definition at all, which is worse
    # than rendering it verbosely.
    sources = alias_sources()
    missing = [
        export.name
        for root in IMPORT_ROOTS
        for export in collect(root)
        if export.kind is Kind.ALIAS and export.name not in sources
    ]
    assert missing == []


def test_the_whole_real_surface_still_renders() -> None:
    # The guard is a raise, so a false positive anywhere on the real surface breaks
    # the generator outright. render() walks every export of every root.
    assert render()


def test_document_has_the_generated_file_header() -> None:
    text = render()
    assert text.startswith("# Python public API surface\n")
    assert "GENERATED FILE — do not edit by hand." in text
    assert "python scripts/api_surface.py" in text
    # The sentence that gives the file its purpose, shared with its two siblings.
    assert "must carry the matching semver bump" in text


def test_document_has_a_section_per_root_with_a_count() -> None:
    text = render()
    for root in IMPORT_ROOTS:
        assert f"## `{root}`\n" in text
    assert "exports." in text


def test_document_ends_with_exactly_one_newline() -> None:
    text = render()
    assert text.endswith("\n")
    assert not text.endswith("\n\n")


def test_the_committed_snapshot_matches_the_generator() -> None:
    """The golden check, in the pattern both sibling gates already use."""
    committed = OUTPUT_PATH.read_text(encoding="utf-8")
    assert committed == render(), (
        "docs/api-surface-python.md is stale — regenerate with "
        "`python scripts/api_surface.py` from sdks/python/ after "
        "`python -m pip install -e .`"
    )


def test_the_import_roots_on_disk_are_the_ones_documented() -> None:
    """The check the golden comparison cannot make.

    A NEW import root added under src/nimbus_sdk/ and never documented would
    leave the golden file matching perfectly while a whole surface went
    unrecorded. `docs/contributing/python-surface.md` is explicit that the roots are
    a deliberate boundary — this is the Python counterpart of Go's hand-maintained
    `packages` list assertion.

    The count is deliberately not written down here. This said "a FIFTH" and
    "the four roots" until #257, by which point there were eight; the roots
    IMPORT_ROOTS lists are the only statement of how many there are.
    """
    src = REPO_ROOT / "sdks" / "python" / "src" / "nimbus_sdk"
    on_disk = {"nimbus_sdk"} | {
        f"nimbus_sdk.{child.name}"
        for child in src.iterdir()
        if child.is_dir()
        and (child / "__init__.py").is_file()
        and child.name != "_data"
    }
    assert on_disk == set(IMPORT_ROOTS), (
        "the import roots under src/nimbus_sdk/ no longer match IMPORT_ROOTS "
        "in scripts/api_surface.py — a new root is a surface decision, not a "
        "detail"
    )


def test_the_snapshot_cannot_pass_vacuously() -> None:
    """A generator that silently produced nothing would match an empty golden
    forever."""
    text = OUTPUT_PATH.read_text(encoding="utf-8")
    assert len(text.splitlines()) > 100
    total = sum(len(collect(root)) for root in IMPORT_ROOTS)
    assert total >= 60


def _has_future_annotations_import(path: Path) -> bool:
    """True iff `path` opens with a real `from __future__ import annotations`.

    Structural and **module-level**, in that order, because each half closes a
    different hole:

    * Structural, not textual — a docstring or a comment that merely mentions the
      string must not count. That was the original bug: a substring match would
      accept a module that talks about the pragma without importing it.
    * Module-level, not ``ast.walk`` — a *future* import is only a directive when
      it appears at the top of the module, before any other statement. ``ast.parse``
      happily accepts one nested inside a function, and ``ast.walk`` would find it,
      so scanning the whole tree reintroduces a narrower version of the same
      false pass. ``compile()`` rejects such a module outright ("from __future__
      imports must occur at the beginning of the file"), so it could never be
      imported — but this guard should still say what it means.

    Walks ``tree.body`` only, skipping a leading docstring, and stops at the first
    statement that is not a ``__future__`` import — exactly the region where a
    future directive is permitted to live.
    """
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    body = list(tree.body)
    first = body[0] if body else None
    # A docstring is a STRING constant specifically. `ast.Constant` alone also
    # matches a bare `1`, `None` or `b""` opening a module — none of which is a
    # docstring, and each of which already ends the future-directive region. Skipping
    # one would let a following future import count when the compiler would reject it.
    if (
        isinstance(first, ast.Expr)
        and isinstance(first.value, ast.Constant)
        and isinstance(first.value.value, str)
    ):
        body = body[1:]  # module docstring
    for node in body:
        if not (isinstance(node, ast.ImportFrom) and node.module == "__future__"):
            return False  # the future-directive region has ended
        if any(alias.name == "annotations" for alias in node.names):
            return True
    return False


def test_every_module_keeps_the_future_annotations_pragma() -> None:
    """The whole cross-version stability argument rests on this pragma.

    Without it a module's annotations are evaluated at definition time and
    render as runtime objects whose repr differs between Python versions —
    which would fail the golden check on some CI legs and not others, with
    nothing pointing at the cause. Failing here names the cause.
    """
    src = REPO_ROOT / "sdks" / "python" / "src" / "nimbus_sdk"
    missing = [
        str(path.relative_to(src))
        for path in sorted(src.rglob("*.py"))
        if not _has_future_annotations_import(path)
    ]
    assert missing == [], f"missing `from __future__ import annotations`: {missing}"


def test_every_export_records_a_defining_file() -> None:
    for root in IMPORT_ROOTS:
        exports = collect(root)
        assert exports, root
        for export in exports:
            assert export.claim_key, f"{root}.{export.name} has no claim key"
            assert not export.claim_key.endswith(".py"), export.claim_key
            assert not export.claim_key.startswith("nimbus_sdk"), export.claim_key


def test_every_rendered_export_bullet_carries_its_defining_file() -> None:
    # Top-level export bullets only: a class member renders indented, and the
    # preamble's prose bullets start `- **`, so neither matches `- \``.
    bullets = [line for line in render().splitlines() if line.startswith("- `")]
    assert bullets, "no export bullets rendered — this guard would pass vacuously"
    for line in bullets:
        assert _EXPORT_BULLET.match(line), line
