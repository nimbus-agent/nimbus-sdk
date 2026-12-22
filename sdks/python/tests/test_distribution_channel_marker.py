"""The marker file's failure handling, beyond what the corpus can express (§6).

The corpus injects a reader that raises ``OSError``; these pin the two failures it
cannot: the DEFAULT reader meeting bytes that are not UTF-8, and an injected reader
raising something other than ``OSError``. Both must be an absent marker, never an
exception.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from nimbus_sdk.distribution_channel import (
    MARKER_FILENAME,
    resolve_distribution_channel,
)


def test_the_marker_filename_is_published() -> None:
    assert MARKER_FILENAME == "nimbus-channel"


def test_a_non_utf8_marker_is_an_absent_marker(tmp_path: Path) -> None:
    (tmp_path / MARKER_FILENAME).write_bytes(b"\xff\xfe\x00desktop")
    exec_path = str(tmp_path / "nimbus")
    assert (
        resolve_distribution_channel(env={}, exec_path=exec_path, realpath=lambda p: p)
        is None
    )


def test_the_default_reader_reads_a_real_marker(tmp_path: Path) -> None:
    (tmp_path / MARKER_FILENAME).write_text("desktop\n", encoding="utf-8")
    exec_path = str(tmp_path / "nimbus")
    assert (
        resolve_distribution_channel(env={}, exec_path=exec_path, realpath=lambda p: p)
        == "desktop"
    )


def test_an_injected_reader_raising_anything_is_an_absent_marker() -> None:
    def broken(_path: str) -> str | None:
        raise ValueError("not a decode error, not an OSError")

    assert (
        resolve_distribution_channel(
            env={},
            exec_path="/opt/nimbus/nimbus",
            realpath=lambda p: p,
            read_file=broken,
            platform="linux",
        )
        is None
    )


def test_a_realpath_raising_anything_yields_the_input_unchanged() -> None:
    # §3.1: not only OSError. The marker sits beside the UNRESOLVED path.
    def broken(_path: str) -> str:
        raise ValueError("not an OSError")

    assert (
        resolve_distribution_channel(
            env={},
            exec_path="/opt/nimbus/nimbus",
            realpath=broken,
            read_file=lambda p: (
                "desktop" if p == "/opt/nimbus/nimbus-channel" else None
            ),
            platform="linux",
        )
        == "desktop"
    )


@pytest.mark.parametrize(
    ("platform", "exec_path", "marker"),
    [
        ("linux", "/nimbus", "/nimbus-channel"),
        ("win32", "C:\\nimbus.exe", "C:\\nimbus-channel"),
        ("linux", "/opt///nimbus", "/opt/nimbus-channel"),
        ("linux", "nimbus", "./nimbus-channel"),
    ],
)
def test_the_marker_is_read_from_the_executables_directory(
    platform: str, exec_path: str, marker: str
) -> None:
    # §6.1's dirname: a root is kept, and a run of separators before the file name is
    # dropped rather than carried into the marker's path.
    assert (
        resolve_distribution_channel(
            env={},
            exec_path=exec_path,
            realpath=lambda p: p,
            read_file=lambda p: "msi" if p == marker else None,
            platform=platform,
        )
        == "msi"
    )
