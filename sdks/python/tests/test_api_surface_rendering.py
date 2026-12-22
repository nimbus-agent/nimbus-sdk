"""How one export renders into the Python surface snapshot, shape by shape."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

import pytest
from api_surface import (
    IMPORT_ROOTS,
    Export,
    Kind,
    alias_sources,
    annotation_sources,
    collect,
    render_export,
)


def test_renders_a_function_signature_as_written() -> None:
    export = next(
        e
        for e in collect("nimbus_sdk.connector_kit")
        if e.name == "resolve_url_with_base"
    )
    lines = render_export(export, alias_sources(), annotation_sources())
    # Annotations render UNQUOTED, as the literal source strings. Every module under
    # src/nimbus_sdk/ has `from __future__ import annotations`, so each annotation is a
    # `str` at runtime and inspect would otherwise repr it as `base_url: 'str'`.
    assert lines == [
        "- `def resolve_url_with_base(base_url: str, path_or_url: str) -> str` "
        "— **frozen** — from `connector_kit/urls`"
    ]


def test_a_default_is_elided_and_never_rendered() -> None:
    # SECURITY CONTROL, not cosmetics. `require_env(name, env=os.environ)` declares
    # os.environ as its default, and repr(os.environ) is the whole process
    # environment — on the machine this was written that included a real
    # ANTHROPIC_API_KEY, a GitHub PAT, a Sonar token and OAuth client secrets.
    # Rendering defaults by repr would write every one of them into a committed,
    # published Markdown file. `...` records that the parameter is optional, which is
    # surface, without its value, which is not.
    export = next(
        e for e in collect("nimbus_sdk.connector_kit") if e.name == "require_env"
    )
    rendered = render_export(export, alias_sources(), annotation_sources())[0]
    assert rendered == (
        "- `def require_env(name: str, env: Mapping[str, str] = ...) -> str` "
        "— **stable** — from `connector_kit/env`"
    )


def test_no_rendered_export_leaks_an_environment_default() -> None:
    # The same control across the WHOLE surface, so a future export with an environment
    # or credential default cannot slip past the one hand-written case above.
    aliases, annotations = alias_sources(), annotation_sources()
    for root in IMPORT_ROOTS:
        for export in collect(root):
            for line in render_export(export, aliases, annotations):
                for marker in ("ANTHROPIC", "TOKEN", "SECRET", "environ("):
                    assert marker not in line, f"{export.name} leaks {marker}"


def test_a_decorated_function_still_renders_its_real_signature() -> None:
    # spec_root is @lru_cache-decorated: its wrapper carries no signature of its own, so
    # _signature has to unwrap before inspecting.
    export = next(e for e in collect("nimbus_sdk") if e.name == "spec_root")
    assert render_export(export, alias_sources(), annotation_sources()) == [
        "- `def spec_root() -> Path` — **stable** — from `spec`"
    ]


def test_renders_an_alias_from_its_source_text() -> None:
    export = next(
        e for e in collect("nimbus_sdk.connector_kit") if e.name == "FieldExtractor"
    )
    assert render_export(export, alias_sources(), annotation_sources()) == [
        "- `FieldExtractor = Callable[[object], Sequence[str | None] | None]` "
        "— **stable** — from `connector_kit/search_filter`",
    ]


def test_renders_data_as_name_and_type() -> None:
    # CONTRACT_VERSIONS is declared `tuple[str, ...]` in source; that declared
    # annotation is what render_export prefers over the bare runtime type `tuple` — the
    # same distinction annotation_sources() itself is tested on above.
    export = next(e for e in collect("nimbus_sdk") if e.name == "CONTRACT_VERSIONS")
    assert render_export(export, alias_sources(), annotation_sources()) == [
        "- `CONTRACT_VERSIONS: tuple[str, ...]` — **frozen** — from `contract`"
    ]


def test_an_alias_missing_from_the_map_fails_loudly() -> None:
    # Rendering it as its repr would be version-dependent; rendering it as nothing would
    # hide surface. Neither is acceptable, so this raises.
    export = Export(
        name="Nowhere",
        kind=Kind.ALIAS,
        obj=int | str,
        stability="stable",
        claim_key="test",
    )
    with pytest.raises(RuntimeError, match="Nowhere"):
        render_export(export, {}, {})


def test_renders_dataclass_fields_not_a_synthesized_init() -> None:
    export = next(e for e in collect("nimbus_sdk") if e.name == "NegotiationOk")
    lines = render_export(export, alias_sources(), annotation_sources())
    assert lines[0] == "- `class NegotiationOk` — **frozen** — from `contract`"
    assert "  - `version: str`" in lines
    # The synthesized __init__ is derived from the fields; recording both would be
    # redundant and would churn whenever dataclasses changes how it builds one.
    assert not any("__init__" in line for line in lines)


def test_renders_protocol_properties_as_attributes() -> None:
    # TextResponse's entire contract is properties. Rendering it with nothing beneath
    # would record a class and none of its surface.
    export = next(
        e for e in collect("nimbus_sdk.connector_kit") if e.name == "TextResponse"
    )
    lines = render_export(export, alias_sources(), annotation_sources())
    # TextResponse is declared `class TextResponse(Protocol)`; the class bullet names
    # its bases, so `Protocol` — admitted because declaring it says "structural, not
    # nominal" — appears here too.
    assert lines[0] == (
        "- `class TextResponse(Protocol)` — **stable** — from `connector_kit/results`"
    )
    assert "  - `ok: bool`" in lines
    assert "  - `status: int`" in lines
    assert "  - `text: str`" in lines


def test_renders_a_hand_written_init() -> None:
    export = next(
        e for e in collect("nimbus_sdk.connector_kit") if e.name == "HttpStatusError"
    )
    lines = render_export(export, alias_sources(), annotation_sources())
    # HttpStatusError subclasses ConnectorKitError; the class bullet names its bases.
    assert lines[0] == (
        "- `class HttpStatusError(ConnectorKitError)` — **stable** "
        "— from `connector_kit/errors`"
    )
    assert any(
        line.startswith("  - `def __init__(self, service: str") for line in lines
    )


def test_omits_underscore_prefixed_members() -> None:
    class Sample:
        def public(self) -> None: ...
        def _private(self) -> None: ...

    lines = render_export(
        Export(
            name="Sample",
            kind=Kind.CLASS,
            obj=Sample,
            stability="stable",
            claim_key="test",
        ),
        {},
        {},
    )
    assert any("public" in line for line in lines)
    assert not any("_private" in line for line in lines)


def test_inherited_members_are_recorded() -> None:
    # JsonBodyResponse defines ONLY `json`; ok/status/text come from TextResponse.
    # Reading vars(cls) would record one of its four members and drop three quarters
    # of an exported Protocol's contract — and a "renders at least one member"
    # assertion would not notice, because one is not zero. This is that assertion
    # done properly.
    export = next(
        e for e in collect("nimbus_sdk.connector_kit") if e.name == "JsonBodyResponse"
    )
    lines = render_export(export, alias_sources(), annotation_sources())
    for member in ("ok: bool", "status: int", "text: str", "json: object"):
        assert f"  - `{member}`" in lines, member


def test_class_bullets_name_their_bases() -> None:
    # UrlResolutionError and MissingEnvError have empty bodies — a docstring and nothing
    # else. Which exception they subclass IS their whole surface, and it is what a
    # consumer writing `except ConnectorKitError` needs to know.
    exports = {e.name: e for e in collect("nimbus_sdk.connector_kit")}
    for name in ("UrlResolutionError", "MissingEnvError", "HttpStatusError"):
        lines = render_export(exports[name], alias_sources(), annotation_sources())
        assert lines[0] == (
            f"- `class {name}(ConnectorKitError)` — **stable** "
            "— from `connector_kit/errors`"
        ), name

    protocol = render_export(
        exports["JsonBodyResponse"], alias_sources(), annotation_sources()
    )
    assert protocol[0] == (
        "- `class JsonBodyResponse(TextResponse, Protocol)` — **stable** "
        "— from `connector_kit/results`"
    )


def test_no_exported_class_is_described_by_name_alone() -> None:
    # The property across the whole real surface: a bullet that is just `class Name`
    # with nothing beneath it and no bases records a name and none of its contract.
    # Bases satisfy this for the empty exception subclasses; members satisfy it for
    # the rest.
    for root in IMPORT_ROOTS:
        for export in collect(root):
            if export.kind is not Kind.CLASS:
                continue
            lines = render_export(export, alias_sources(), annotation_sources())
            # lines[0] carries a trailing " — **tier**" now; strip it before checking
            # whether the backtick-wrapped bullet itself names a base.
            code = lines[0].split(" — **")[0]
            described = len(lines) > 1 or code.rstrip("`").endswith(")")
            assert described, f"{export.name} rendered with no members and no bases"


def test_object_and_exception_internals_are_not_recorded() -> None:
    # The MRO walk stops at the package boundary. Without that cutoff, HttpStatusError
    # would pull in BaseException.args and with_traceback, which are not this package's
    # surface and would churn whenever CPython changed them.
    export = next(
        e for e in collect("nimbus_sdk.connector_kit") if e.name == "HttpStatusError"
    )
    rendered = "\n".join(render_export(export, alias_sources(), annotation_sources()))
    for leaked in ("with_traceback", "args", "add_note"):
        assert leaked not in rendered, leaked


@dataclass(frozen=True, slots=True)
class _SyntheticRecord:
    """Stands in for contract.py's frozen dataclasses."""

    version: str
    count: int


class _SyntheticProtocol(Protocol):
    """Stands in for TextResponse — contract is entirely properties."""

    @property
    def ok(self) -> bool: ...


class _SyntheticError(Exception):
    """Stands in for HttpStatusError — a hand-written __init__."""

    def __init__(self, service: str, status: int) -> None:
        super().__init__(f"{service} {status}")

    def detail(self) -> str:
        return "detail"

    def _hidden(self) -> None: ...


def test_format_dataclass_fields() -> None:
    record = Export(
        name="Record",
        kind=Kind.CLASS,
        obj=_SyntheticRecord,
        stability="stable",
        claim_key="test",
    )
    lines = render_export(record, {}, {})
    assert lines[0] == "- `class Record` — **stable** — from `test`"
    assert "  - `version: str`" in lines
    assert "  - `count: int`" in lines


def test_format_protocol_property() -> None:
    lines = render_export(
        Export(
            name="Proto",
            kind=Kind.CLASS,
            obj=_SyntheticProtocol,
            stability="stable",
            claim_key="test",
        ),
        {},
        {},
    )
    # _SyntheticProtocol is declared `class _SyntheticProtocol(Protocol)`; the class
    # bullet names its bases, so `Protocol` appears here too.
    assert lines == [
        "- `class Proto(Protocol)` — **stable** — from `test`",
        "  - `ok: bool`",
    ]


def test_format_hand_written_init_and_method_and_omitted_private() -> None:
    lines = render_export(
        Export(
            name="Err",
            kind=Kind.CLASS,
            obj=_SyntheticError,
            stability="stable",
            claim_key="test",
        ),
        {},
        {},
    )
    # _SyntheticError subclasses Exception directly, with an empty-bodied ancestor
    # (like FrameTooLongError and ConnectorKitError in the real surface) that the
    # class bullet still names — see _NAMED_EVEN_UNOWNED_BASES.
    assert lines[0] == "- `class Err(Exception)` — **stable** — from `test`"
    assert "  - `def __init__(self, service: str, status: int) -> None`" in lines
    assert "  - `def detail(self) -> str`" in lines
    assert not any("_hidden" in line for line in lines)


class _SyntheticUnknownShape:
    """A member shape the renderer does not know: a @staticmethod."""

    @staticmethod
    def build() -> str:
        return "built"


def test_an_unrecognised_public_member_fails_loudly() -> None:
    # A @staticmethod is neither a property nor an inspect.isfunction, so before the
    # `else` arm it rendered as NOTHING — the published surface would have changed with
    # a green gate, the golden file matching a generator that had quietly stopped
    # recording part of the contract. Same reasoning as _signature's RuntimeError.
    export = Export(
        name="Unknown",
        kind=Kind.CLASS,
        obj=_SyntheticUnknownShape,
        stability="stable",
        claim_key="test",
    )
    with pytest.raises(RuntimeError, match="build"):
        render_export(export, {}, {})


def test_a_slots_dataclass_does_not_trip_the_unrecognised_member_guard() -> None:
    # @dataclass(slots=True) puts a member_descriptor in vars(cls) for every field —
    # 16 across the real surface — and those fields are already emitted by the
    # dataclass branch. A naive `else: raise` would fire on every one of them.
    record = Export(
        name="Record",
        kind=Kind.CLASS,
        obj=_SyntheticRecord,
        stability="stable",
        claim_key="test",
    )
    lines = render_export(record, {}, {})
    assert lines == [
        "- `class Record` — **stable** — from `test`",
        "  - `version: str`",
        "  - `count: int`",
    ]
