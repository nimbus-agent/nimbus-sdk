"""The envelope's two encodings: §4's strict base64url and §6/§7's protected header.

Mirrors ``sdks/typescript/src/signing/{base64url,jws}.test.ts`` case for case.
"""

from __future__ import annotations

import json
import math

import pytest
from _signature_reason import reason_of as _reason

from nimbus_sdk.signing import (
    base64url_decode,
    base64url_encode,
    encode_protected_header,
    parse_protected_header,
    signing_input,
)

# ---------------------------------------------------------------------------- §4


def test_encoding_the_empty_string() -> None:
    assert base64url_encode(b"") == ""


def test_encoding_emits_the_url_alphabet_never_plus_slash_or_equals() -> None:
    assert base64url_encode(bytes([251, 255])) == "-_8"


def test_encoding_round_trips_every_byte_value() -> None:
    every = bytes(range(256))
    assert base64url_decode(base64url_encode(every)) == every


def test_the_empty_string_decodes_to_zero_octets() -> None:
    assert base64url_decode("") == b""


def test_a_canonical_two_character_quantum_is_accepted() -> None:
    assert base64url_decode("QQ") == b"\x41"


@pytest.mark.parametrize(
    "candidate",
    [
        # The rule no runtime enforces: base64.urlsafe_b64decode("QR==") is 0x41 too.
        pytest.param("QR", id="trailing-bits-two-char-quantum"),
        pytest.param("QUJ", id="trailing-bits-three-char-quantum"),
        pytest.param("A", id="length-one-mod-four"),
        pytest.param("QQ==", id="padding"),
        pytest.param("+w", id="standard-base64-plus"),
        pytest.param("/w", id="standard-base64-slash"),
        pytest.param(" QQ", id="leading-space"),
        pytest.param("QQ ", id="trailing-space"),
        pytest.param("Q\nQ", id="embedded-newline"),
        pytest.param("Q\tQ", id="embedded-tab"),
        pytest.param("Qé", id="non-ascii"),
    ],
)
def test_strict_decoding_rejects(candidate: str) -> None:
    assert _reason(lambda: base64url_decode(candidate)) == "base64url-invalid"


def test_the_stdlib_decoder_would_have_accepted_the_trailing_bits_case() -> None:
    """Why §4 rule 4 is hand-rolled, asserted rather than asserted-about.

    ``base64.urlsafe_b64decode`` yields the same octet for two distinct strings, which
    for a signature envelope is malleability: a ``protected`` value can be altered
    without altering what it decodes to. If a future CPython starts rejecting ``"QR"``
    this test fails and the comment above the decoder can be retired — until then it is
    measured, not suspected.
    """
    import base64

    assert base64.urlsafe_b64decode("QQ==") == base64.urlsafe_b64decode("QR==") == b"A"


# ------------------------------------------------------------------------ §6, §7


def _b64(value: object) -> str:
    return base64url_encode(json.dumps(value).encode("utf-8"))


def test_encode_emits_canonical_key_order_alg_before_kid() -> None:
    encoded = encode_protected_header({"alg": "EdDSA", "kid": "abc"})
    assert base64url_decode(encoded) == b'{"alg":"EdDSA","kid":"abc"}'


def test_encode_omits_an_absent_alg() -> None:
    # Not {"alg":"","kid":…}: that is a different signing input for the same header,
    # which is a cross-language signature failure rather than a formatting difference.
    assert base64url_decode(encode_protected_header({"kid": "abc"})) == b'{"kid":"abc"}'


def test_encode_round_trips_through_the_parser() -> None:
    header = encode_protected_header({"alg": "EdDSA", "kid": "abc"})
    assert parse_protected_header(header) == {"alg": "EdDSA", "kid": "abc"}


def test_a_non_eddsa_alg_survives_the_parser() -> None:
    # Step 8 rejects it, after key resolution — so an unknown kid still beats it.
    assert parse_protected_header(_b64({"alg": "ES256", "kid": "abc"})) == {
        "alg": "ES256",
        "kid": "abc",
    }


def test_a_header_with_no_alg_survives_the_parser() -> None:
    assert parse_protected_header(_b64({"kid": "abc"})) == {"kid": "abc"}


@pytest.mark.parametrize(
    ("encoded", "expected"),
    [
        pytest.param("!!!", "base64url-invalid", id="invalid-base64url-first"),
        pytest.param(base64url_encode(b"{"), "protected-malformed", id="not-json"),
        pytest.param(_b64([1]), "protected-malformed", id="json-array"),
        pytest.param(_b64("abc"), "protected-malformed", id="json-string"),
        pytest.param(_b64(None), "protected-malformed", id="json-null"),
        pytest.param(
            base64url_encode(bytes([0xFF, 0xFE])),
            "protected-malformed",
            id="ill-formed-utf8",
        ),
        # json.loads accepts NaN/Infinity by default — a CPython extension to RFC 8259
        # that JSON.parse and encoding/json both refuse. Without `parse_constant` these
        # three parse in Python and report protected-unknown-member and
        # crit-unsupported, a Python-only third answer inside §10's closed token set on
        # attacker-supplied input.
        pytest.param(
            _b64({"alg": "EdDSA", "kid": "abc", "typ": float("nan")}),
            "protected-malformed",
            id="nan-beats-the-unknown-member-check",
        ),
        pytest.param(
            _b64({"kid": "a", "crit": float("nan")}),
            "protected-malformed",
            id="nan-beats-the-crit-check",
        ),
        pytest.param(
            _b64({"alg": "EdDSA", "kid": "abc", "typ": float("inf")}),
            "protected-malformed",
            id="infinity",
        ),
        pytest.param(
            _b64({"alg": "EdDSA", "kid": "abc", "typ": float("-inf")}),
            "protected-malformed",
            id="negative-infinity",
        ),
        # A leading BOM is not JSON, and Python's strict decoder keeps U+FEFF where
        # TypeScript's TextDecoder silently strips it. Go rejects too; this pins Python
        # on Go's side rather than leaving the agreement accidental.
        pytest.param(
            base64url_encode('﻿{"alg":"EdDSA","kid":"abc"}'.encode()),
            "protected-malformed",
            id="leading-bom",
        ),
        pytest.param(_b64({"alg": "EdDSA"}), "protected-malformed", id="absent-kid"),
        pytest.param(
            _b64({"alg": "EdDSA", "kid": 1}), "protected-malformed", id="non-string-kid"
        ),
        pytest.param(
            _b64({"alg": 1, "kid": "abc"}), "protected-malformed", id="non-string-alg"
        ),
        pytest.param(
            _b64({"alg": None, "kid": "abc"}),
            "protected-malformed",
            id="null-alg-is-present-and-not-a-string",
        ),
        pytest.param(
            _b64({"alg": "EdDSA", "kid": "abc", "crit": ["x"]}),
            "crit-unsupported",
            id="crit",
        ),
        pytest.param(
            _b64({"alg": "EdDSA", "kid": "abc", "typ": "JWT"}),
            "protected-unknown-member",
            id="unknown-member",
        ),
        # §8: step 3 precedes step 4, so a crit header with no kid is
        # protected-malformed. A reader who thinks of crit as the most alarming thing in
        # a header will expect the other token.
        pytest.param(
            _b64({"crit": ["x"]}), "protected-malformed", id="absent-kid-beats-crit"
        ),
    ],
)
def test_the_parser_rejects(encoded: str, expected: str) -> None:
    assert _reason(lambda: parse_protected_header(encoded)) == expected


def test_the_stdlib_parser_would_have_accepted_nan() -> None:
    """Why ``parse_constant`` is passed, measured rather than asserted-about.

    ``json.loads`` accepts JSON5's ``NaN``/``Infinity`` where ``JSON.parse`` and
    ``encoding/json`` refuse them. If a future CPython stops, this fails and the
    ``parse_constant`` hook can be reconsidered.
    """
    assert math.isnan(json.loads('{"typ": NaN}')["typ"])


@pytest.mark.parametrize(
    "kid",
    [pytest.param("\ud800", id="high"), pytest.param("abc\udfff", id="low-trailing")],
)
def test_a_lone_surrogate_in_kid_is_protected_malformed(kid: str) -> None:
    """A per-binding unit test, corpus-inexpressible for the same reason as the others.

    ``canonicalize`` raises ``CanonicalizationError`` for a lone surrogate, and a
    ``kid`` carrying one is reachable through this public function —
    ``json.loads('"\\ud800"')`` is any registry handing back a malformed key set.
    Unwrapped it escapes §10's closed set of ten tokens; Go already reports
    ``protected-malformed`` here.
    """
    assert (
        _reason(lambda: encode_protected_header({"kid": kid})) == "protected-malformed"
    )


def test_a_lone_surrogate_in_alg_is_protected_malformed_too() -> None:
    assert (
        _reason(lambda: encode_protected_header({"alg": "\ud800", "kid": "abc"}))
        == "protected-malformed"
    )


def test_an_empty_alg_is_protected_malformed() -> None:
    """§6 requires a present ``alg`` to be a non-empty string.

    Per-binding rather than a corpus case, and for the opposite reason to the
    surrogates above: the input is unrepresentable in Go, whose ``Alg`` is a plain
    string whose zero value *means* absent. That was the divergence — Go emitted
    ``{"kid":…}`` where this function emitted ``{"alg":"","kid":…}``, a different
    signing input for the same header, across a published pure function. Measured
    after the fix: all three emit
    ``eyJraWQiOiJrIn0`` for an absent ``alg``, and no binding can produce a header
    carrying an empty one.
    """
    assert (
        _reason(lambda: encode_protected_header({"alg": "", "kid": "abc"}))
        == "protected-malformed"
    )


def test_signing_input_is_ascii_protected_dot_b64url_payload() -> None:
    assert signing_input("aGVhZGVy", b"{}") == b"aGVhZGVy.e30"
