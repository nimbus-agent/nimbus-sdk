"""Run the Python code blocks in the SDK README as tests.

The TypeScript docs snippets are compiled by the test in
``sdks/typescript/scripts/docs-snippets.test.ts``. This keeps the Python README,
which is also the PyPI package page, from drifting the same way.
"""

from __future__ import annotations

import re
from pathlib import Path

import pytest

README = Path(__file__).resolve().parents[1] / "README.md"
_OPENING_FENCE = re.compile(r"^```(?P<info>\S*)\s*$")


class _HandshakeIO:
    """In-memory stream for the handshake example: one hello frame, then EOF."""

    def __init__(self) -> None:
        self._frames: list[bytes] = [b'{"nimbus":"hello","contractVersions":["1"]}\n']
        self.written: list[bytes] = []

    def read(self) -> bytes | None:
        return self._frames.pop(0) if self._frames else None

    def write(self, chunk: bytes) -> None:
        self.written.append(chunk)


def _python_blocks(markdown: str) -> list[tuple[int, str]]:
    """Return ``(opening fence line, code)`` for every fenced ``python`` block."""
    lines = markdown.splitlines()
    blocks: list[tuple[int, str]] = []
    index = 0
    while index < len(lines):
        match = _OPENING_FENCE.match(lines[index])
        if match is None:
            index += 1
            continue
        start = index
        body: list[str] = []
        index += 1
        while index < len(lines) and not lines[index].startswith("```"):
            body.append(lines[index])
            index += 1
        if index == len(lines):
            raise ValueError(
                f"{README.name}: fence opened at line {start + 1} is never closed"
            )
        if match.group("info").lower() == "python":
            blocks.append((start + 1, "\n".join(body) + "\n"))
        index += 1
    return blocks


BLOCKS = _python_blocks(README.read_text(encoding="utf-8"))


def test_readme_has_python_examples() -> None:
    assert BLOCKS, f"no ```python blocks found in {README}"


@pytest.mark.parametrize(
    ("line", "code"),
    BLOCKS,
    ids=[f"line-{line}" for line, _ in BLOCKS],
)
def test_readme_python_block(line: int, code: str) -> None:
    namespace: dict[str, object] = {"__name__": "readme_example", "io": _HandshakeIO()}
    exec(compile(code, f"{README.name}:{line}", "exec"), namespace)


def test_python_blocks_ignores_other_languages_and_reports_fence_line() -> None:
    markdown = "# Title\n\n```bash\nls\n```\n\n```Python\nx = 1\n```\n"
    assert _python_blocks(markdown) == [(7, "x = 1\n")]


def test_python_blocks_rejects_unclosed_fence() -> None:
    with pytest.raises(ValueError, match="never closed"):
        _python_blocks("```python\nx = 1\n")
