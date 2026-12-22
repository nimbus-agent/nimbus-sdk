"""Reading the §10 token off a refused signing call."""

from __future__ import annotations

from collections.abc import Callable

import pytest

from nimbus_sdk.signing import SignatureError


def reason_of(fn: Callable[[], object]) -> str:
    """The reason ``fn`` is refused with; fails the test if it is not refused."""
    with pytest.raises(SignatureError) as excinfo:
        fn()
    return excinfo.value.reason
