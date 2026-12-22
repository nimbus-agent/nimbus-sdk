"""What the surface generator refuses, and what it leaves out of its source maps."""

from __future__ import annotations

from pathlib import Path

import pytest
from api_surface import (
    Export,
    Kind,
    alias_sources,
    annotation_sources,
    collect,
    defining_modules,
    render_export,
)
from surface_snapshot import sources


def _source_tree(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, modules: dict[str, str]
) -> None:
    package = tmp_path / "nimbus_sdk"
    package.mkdir()
    for name, text in modules.items():
        (package / name).write_text(text, encoding="utf-8")
    monkeypatch.setattr(sources, "_SRC", package)


def test_a_module_without_all_is_not_a_published_root() -> None:
    with pytest.raises(RuntimeError, match=r"nimbus_sdk\.spec declares no __all__"):
        collect("nimbus_sdk.spec")


def test_a_function_without_a_signature_fails_rather_than_degrading() -> None:
    export = Export(
        name="smallest",
        kind=Kind.FUNCTION,
        obj=min,
        stability="stable",
        claim_key="test",
    )
    with pytest.raises(RuntimeError, match="no signature for smallest"):
        render_export(export, {}, {})


def test_a_name_defined_in_two_modules_is_refused(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    _source_tree(tmp_path, monkeypatch, {"a.py": "LIMIT = 1\n", "b.py": "LIMIT = 2\n"})
    with pytest.raises(RuntimeError, match='"LIMIT" is defined in both'):
        defining_modules()


def test_only_plain_module_level_names_are_recorded(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    text = "import os\nLEFT, RIGHT = 1, 2\nos.flag: int = 1\nKEPT: int = 3\n"
    _source_tree(tmp_path, monkeypatch, {"a.py": text})
    assert alias_sources() == {}
    assert annotation_sources() == {"KEPT": "int"}
    assert list(defining_modules()) == ["KEPT"]
