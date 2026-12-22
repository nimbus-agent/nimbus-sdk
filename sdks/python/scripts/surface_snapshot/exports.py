"""What each published root exports, read by importing it."""

from __future__ import annotations

import importlib
import inspect
import types
from dataclasses import dataclass
from enum import StrEnum

from surface_snapshot.sources import defining_modules
from surface_snapshot.stability import stability_of


class Kind(StrEnum):
    """What an exported name is, which decides how it renders."""

    FUNCTION = "function"
    CLASS = "class"
    ALIAS = "alias"
    DATA = "data"


@dataclass(frozen=True)
class Export:
    """One name from a root's ``__all__``."""

    name: str
    kind: Kind
    obj: object
    stability: str
    claim_key: str


#: Runtime types that mean "this name is a type alias, not data". Measured on 3.14.6
#: against the three aliases the real surface contains:
#:
#:   FieldExtractor = Callable[[object], Sequence[str | None] | None]  -> GenericAlias
#:   SearchFilter   = Callable[..., list[object]]                      -> GenericAlias
#:   HelloResult    = HelloOk | HelloRefused                           -> UnionType
#:
#: `typing`-spelled aliases (`typing.Optional[str]`) are `typing._GenericAlias`, which
#: is neither — hence the `__module__ == "typing"` check in `_classify`. There is no
#: `import typing` for it; it is a string comparison.
_ALIAS_TYPES = (types.UnionType, types.GenericAlias)


def _classify(obj: object) -> Kind:
    if inspect.isclass(obj):
        return Kind.CLASS
    if inspect.isroutine(obj):
        # isroutine, not isfunction/isbuiltin: `nimbus_sdk.spec_root` is @lru_cache-
        # decorated, so its runtime type is `functools._lru_cache_wrapper` — neither a
        # function nor a builtin. Under the narrower checks a published function fell
        # through to DATA and would have rendered as `spec_root: _lru_cache_wrapper`.
        return Kind.FUNCTION
    if isinstance(obj, _ALIAS_TYPES):
        return Kind.ALIAS
    if getattr(obj, "__module__", None) == "typing":
        # `Callable[[object], ...]` from `collections.abc` is a GenericAlias caught
        # above; the `typing` spellings land here.
        return Kind.ALIAS
    return Kind.DATA


def collect(root: str) -> list[Export]:
    """Every name in ``root``'s ``__all__``, sorted by name.

    Sorted because ``__all__`` order is editorial — a reordering is not a surface change
    and must not produce a diff.
    """
    module = importlib.import_module(root)
    names = getattr(module, "__all__", None)
    if names is None:
        raise RuntimeError(f"{root} declares no __all__; it is not a published root")
    defining = defining_modules()
    exports = [
        Export(
            name=name,
            kind=_classify(getattr(module, name)),
            obj=getattr(module, name),
            stability=stability_of(name, defining),
            claim_key=defining[name].claim_key,
        )
        for name in names
    ]
    return sorted(exports, key=lambda export: export.name)
