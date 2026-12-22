"""Which stability tier a published name carries."""

from __future__ import annotations

import importlib

from surface_snapshot.sources import Defining

#: The three tiers. No other value is valid, and there is no default.
_TIERS = frozenset({"frozen", "stable", "experimental"})


def stability_of(name: str, defining: dict[str, Defining]) -> str:
    """The tier for ``name``: its defining module's default, or that module's
    override."""
    entry = defining.get(name)
    if entry is None:
        raise RuntimeError(
            f'"{name}" has no defining module under src/nimbus_sdk/.\n'
            "Fix: check for a typo in the name, or add a module-level "
            f"definition for `{name}` under src/nimbus_sdk/, then re-run "
            "`python scripts/api_surface.py`.\n"
            "See docs/rfcs/0015-tiered-stability.md."
        )
    module_path = entry.module
    module = importlib.import_module(module_path)
    overrides: dict[str, str] = getattr(module, "__stability_overrides__", {})
    default: str | None = getattr(module, "__stability__", None)
    tier: str | None = overrides.get(name, default)
    if tier is None:
        raise RuntimeError(
            f'{module_path} declares no __stability__ (needed for "{name}").\n'
            "Every module reachable from the published surface must declare "
            "a tier.\n"
            'Fix: add `__stability__ = "frozen"` (or "stable" / '
            f'"experimental") at module level in {module_path}, then re-run '
            "`python scripts/api_surface.py`.\n"
            "See docs/rfcs/0015-tiered-stability.md for which tier applies."
        )
    if tier not in _TIERS:
        raise RuntimeError(
            f'{module_path} declares unknown tier "{tier}" '
            f'(needed for "{name}").\n'
            "Fix: __stability__ (and any __stability_overrides__ entry) must "
            'be exactly one of "frozen", "stable", "experimental" — correct '
            f"it in {module_path}, then re-run "
            "`python scripts/api_surface.py`.\n"
            "See docs/rfcs/0015-tiered-stability.md for which tier applies."
        )
    return tier
