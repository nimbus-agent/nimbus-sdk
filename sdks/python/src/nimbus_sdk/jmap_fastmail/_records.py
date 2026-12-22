"""Reading records and strings out of a parsed, untrusted JMAP value (§3)."""

from __future__ import annotations

from typing import Any

#: Unpublished -- no root's ``__all__`` names anything defined here -- but tiered all
#: the same, as ``_whitespace.py`` is.
__stability__ = "experimental"

# ---------------------------------------------------------------------------
# §3 Two primitives
# ---------------------------------------------------------------------------


def _as_record(value: object) -> dict[str, Any] | None:
    """§3 -- a non-null, non-array object, else an absence.

    ``isinstance(v, dict)`` gets the array exclusion for free; JavaScript needs an
    explicit ``Array.isArray`` arm because ``typeof [] === "object"`` there.
    """
    return value if isinstance(value, dict) else None


def _as_string(value: object) -> str | None:
    """§3 -- a string that is NOT empty, else an absence.

    The empty-string rule is the one §3 predicts will be missed. Throughout this module
    "absent" and "present but empty" are the same condition for a string field: a
    binding whose ``as_string`` returned ``""`` would build a session with ``apiUrl=""``
    and then try to fetch it.
    """
    if isinstance(value, str) and value != "":
        return value
    return None
