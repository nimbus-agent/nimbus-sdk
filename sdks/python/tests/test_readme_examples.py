"""Execute the Python package README examples without a peer or network."""

from __future__ import annotations

import re
from pathlib import Path

import pytest

README = Path(__file__).resolve().parents[1] / "README.md"


class _HelloPeer:
    """An in-memory stream: one valid hello, then EOF."""

    def __init__(self) -> None:
        self._chunks = iter([b'{"nimbus":"hello","contractVersions":["1"]}\n'])
        self.written: list[bytes] = []

    def read(self) -> bytes | None:
        return next(self._chunks, None)

    def write(self, chunk: bytes) -> None:
        self.written.append(chunk)


def _python_examples() -> list[tuple[int, str]]:
    text = README.read_text(encoding="utf-8")
    examples = [
        (text.count("\n", 0, match.start("code")) + 1, match.group("code"))
        for match in re.finditer(
            r"^```(?P<language>[^\n`]*)\n(?P<code>.*?)^```[ \t]*$",
            text,
            re.MULTILINE | re.DOTALL,
        )
        if match.group("language").strip() == "python"
    ]
    if not examples:
        raise AssertionError(f"No Python code blocks found in {README}")
    return examples


EXAMPLES = _python_examples()


@pytest.mark.parametrize(
    ("line", "code"), EXAMPLES, ids=[f"line-{line}" for line, _ in EXAMPLES]
)
def test_readme_example(line: int, code: str) -> None:
    namespace: dict[str, object] = {"io": _HelloPeer()}
    # Pad the snippet so exceptions point to their actual line in README.md.
    exec(compile("\n" * (line - 1) + code, str(README), "exec"), namespace)
