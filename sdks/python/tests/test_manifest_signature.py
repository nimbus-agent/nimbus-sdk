"""Unit tests for the pure envelope layer.

Mirrors ``sdks/typescript/src/signing/jwk.test.ts`` case for case, so a divergence
shows up here rather than only in the shared corpus. The encodings underneath are in
``test_manifest_signature_encoding.py``.

§8 verification and §9 signing are covered at the bottom of this file, against the
from-scratch Ed25519 in ``nimbus_sdk.signing._ed25519``. The shared corpus pins the
step order case by case; what lives here is the round trip, the orderings the corpus
cannot express in Python's types, and §9's correspondence rule.
"""

from __future__ import annotations

import json
from copy import deepcopy

import pytest
from _signature_reason import reason_of as _reason

from nimbus_sdk.signing import (
    SIGNATURE_REASONS,
    Jwk,
    SignatureError,
    base64url_decode,
    base64url_encode,
    encode_protected_header,
    generate_signing_key,
    jwk_thumbprint,
    sign_manifest,
    verify_manifest_signature,
)

RFC8037_KEY: Jwk = {
    "kty": "OKP",
    "crv": "Ed25519",
    "x": "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo",
}
RFC8037_THUMBPRINT = "kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k"

#: §5's worked example: the 79 octets the thumbprint is the SHA-256 of.
RFC8037_CANONICAL = (
    '{"crv":"Ed25519","kty":"OKP","x":"11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo"}'
)


# --------------------------------------------------------------------------- §10


def test_the_reason_set_is_closed_at_ten() -> None:
    assert len(SIGNATURE_REASONS) == 10
    assert len(set(SIGNATURE_REASONS)) == 10


def test_a_canonicalization_reason_travels_alongside_the_token() -> None:
    # §10: the underlying canonical-json.md §9 reason must be reachable ALONGSIDE the
    # token, never reported AS one of the ten.
    error = SignatureError(
        "canonicalization-failed", canonicalization_reason="lone-surrogate"
    )
    assert error.reason == "canonicalization-failed"
    assert error.canonicalization_reason == "lone-surrogate"
    assert SignatureError("base64url-invalid").canonicalization_reason is None


# ---------------------------------------------------------------------------- §5


def test_thumbprint_matches_rfc_8037s_published_example() -> None:
    assert jwk_thumbprint(RFC8037_KEY) == RFC8037_THUMBPRINT


def test_thumbprint_ignores_kid_use_alg_and_key_ops() -> None:
    # Without projection these extras land in the hash input and the thumbprint stops
    # matching every standard JOSE tool — and, because §8 step 6 selects by thumbprint
    # equality, turns a genuinely trusted key into kid-unknown.
    decorated: Jwk = {
        **RFC8037_KEY,
        "kid": "ignored",
        "use": "sig",
        "alg": "EdDSA",
        "key_ops": ["verify"],
    }
    assert jwk_thumbprint(decorated) == RFC8037_THUMBPRINT


def test_a_private_key_thumbprints_as_its_public_half() -> None:
    private: Jwk = {**RFC8037_KEY, "d": "nWGxne_9WmC6hEr0kuwsxERJxWl7MmkZcDusAxyuf2A"}
    assert jwk_thumbprint(private) == RFC8037_THUMBPRINT


def test_thumbprint_step_2_is_a_reuse_of_canonicalization() -> None:
    """§5 step 2's hash input is exactly what ``canonicalize`` emits for the projection.

    Pinned so a future divergence between the two definitions fails CI rather than a
    signature in production. The other two bindings each pin the same coincidence.
    """
    import hashlib

    from nimbus_sdk.signing import canonicalize

    projection = {member: RFC8037_KEY[member] for member in ("crv", "kty", "x")}
    assert canonicalize(projection) == RFC8037_CANONICAL
    assert len(RFC8037_CANONICAL.encode("utf-8")) == 79
    digest = hashlib.sha256(RFC8037_CANONICAL.encode("utf-8")).digest()
    assert base64url_encode(digest) == RFC8037_THUMBPRINT


@pytest.mark.parametrize(
    "key",
    [
        pytest.param({"kty": "OKP", "crv": "Ed25519"}, id="no-x"),
        pytest.param({"kty": "OKP", "x": RFC8037_KEY["x"]}, id="no-crv"),
        pytest.param(
            {"kty": "OKP", "crv": 25519, "x": RFC8037_KEY["x"]}, id="non-string-crv"
        ),
        # {crv, kty, x} is OKP's required-member set. An EC key's is {crv, kty, x, y},
        # so this projection would produce a digest that is not that key's thumbprint —
        # and treating it as one would let an unrelated key match a kid.
        pytest.param({"kty": "EC", "crv": "P-256", "x": "abc"}, id="non-okp"),
        pytest.param({}, id="empty"),
        # Mirrors TypeScript's "rejects null and a non-object key": a rotation set read
        # off the wire can hold anything, and `.get` on one of these would raise a bare
        # AttributeError — outside §10's closed set, and fatal to §8 step 6's skip.
        pytest.param(None, id="none"),
        pytest.param("OKP", id="string"),
        pytest.param([("kty", "OKP")], id="pairs-list"),
    ],
)
def test_an_unthumbprintable_key_is_key_unsupported(key: Jwk) -> None:
    assert _reason(lambda: jwk_thumbprint(key)) == "key-unsupported"


@pytest.mark.parametrize(
    "key",
    [
        pytest.param({"kty": "OKP", "crv": "Ed25519", "x": "\ud800"}, id="x"),
        pytest.param(
            {"kty": "OKP", "crv": "Ed25519\udfff", "x": RFC8037_KEY["x"]}, id="crv"
        ),
    ],
)
def test_a_lone_surrogate_is_key_unsupported_not_a_canonicalization_error(
    key: Jwk,
) -> None:
    """A per-binding unit test rather than a corpus case, on RFC-0020 §5's precedent.

    A lone surrogate cannot survive a shared corpus — Go's JSON decoder mangles it — so
    the rule is pinned in each binding instead. ``canonicalize`` rejects one with a
    ``CanonicalizationError``, and such a ``crv`` or ``x`` is reachable from
    ``json.loads('"\\ud800"')``: any registry handing back a malformed key set. That
    error is not one of §10's ten tokens, and §8 step 6's loop re-raises anything that
    is not a ``SignatureError``, so unwrapped it would abort verification where Go skips
    the key and reports ``kid-unknown``.
    """
    assert json.loads('"\\ud800"') == "\ud800"  # the input really is reachable
    assert _reason(lambda: jwk_thumbprint(key)) == "key-unsupported"


def test_an_x25519_key_is_thumbprintable_so_step_7_can_reject_it() -> None:
    # §8 step 7 is what rejects a non-signing curve, and it can only be reached by a key
    # whose thumbprint matched a kid. A binding that refused X25519 here would report
    # kid-unknown where the contract says key-unsupported.
    thumbprint = jwk_thumbprint({"kty": "OKP", "crv": "X25519", "x": RFC8037_KEY["x"]})
    assert len(thumbprint) == 43
    assert set(thumbprint) <= set(
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    )


# ------------------------------------------------------------------------ §8, §9

MANIFEST: dict[str, object] = {
    "id": "com.example.demo",
    "version": "1.0.0",
    "publisher": {"id": "example"},
}


def test_round_trip() -> None:
    """§9: an envelope a conformant signer produces MUST verify under §8 — a
    requirement of the document, not merely a property implementations are expected to
    have.

    Returning at all is the assertion. §8 either completes step 10 or raises exactly one
    §10 token; there is no partial success in this contract and nothing to compare
    against, which is why the verifier is ``-> None`` rather than ``-> bool``.
    """
    private, public = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    verify_manifest_signature(signed, [public])


def test_signing_is_deterministic() -> None:
    """RFC 8032 signing is deterministic, so the same manifest and key give the same
    envelope every time — there is no nonce for a caller to have to pin."""
    private, _ = generate_signing_key()
    assert sign_manifest(MANIFEST, private) == sign_manifest(MANIFEST, private)


def test_sign_does_not_mutate_the_manifest() -> None:
    """§9's non-mutation rule: the signer returns the envelope, the caller assigns
    it."""
    private, _ = generate_signing_key()
    before = deepcopy(MANIFEST)
    sign_manifest(MANIFEST, private)
    assert MANIFEST == before


def test_an_existing_signature_does_not_affect_the_bytes_signed() -> None:
    """§9 step 4 strips the top-level ``signature`` member, so re-signing an already
    signed manifest reproduces the envelope rather than signing over it."""
    private, _ = generate_signing_key()
    envelope = sign_manifest(MANIFEST, private)
    assert sign_manifest({**MANIFEST, "signature": envelope}, private) == envelope


def test_a_mutated_manifest_fails() -> None:
    private, public = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    mutated = {**signed, "version": "1.0.1"}
    assert (
        _reason(lambda: verify_manifest_signature(mutated, [public]))
        == "signature-invalid"
    )


def test_a_non_corresponding_d_is_rejected_before_canonicalization() -> None:
    """§9 step 1. Go compares the derived key to ``x``; Python does the same.

    The manifest handed in here is uncanonicalizable, so a check performed after step 4
    would answer ``canonicalization-failed`` where the contract says ``key-unsupported``
    — the exact divergence §9's step list exists to close, and one that was found and
    fixed in TypeScript.
    """
    private_a, _ = generate_signing_key()
    _, public_b = generate_signing_key()
    mismatched = {**private_a, "x": public_b["x"]}
    assert (
        _reason(lambda: sign_manifest({**MANIFEST, "bad": 1.5}, mismatched))
        == "key-unsupported"
    )


@pytest.mark.parametrize("junk", [None, "jwk", 7, ["OKP"]])
def test_a_private_key_that_is_not_a_mapping_is_key_unsupported(junk: object) -> None:
    """§9 step 1, mirroring TypeScript's "a null or non-object private key" case: the
    key's type is settled before any member is read, so ``.get`` never meets one of
    these and raises a bare ``AttributeError`` instead of a §10 token."""
    assert (
        _reason(lambda: sign_manifest(MANIFEST, junk))  # type: ignore[arg-type]
        == "key-unsupported"
    )


@pytest.mark.parametrize(
    "override",
    [
        pytest.param({"kty": "EC"}, id="non-okp"),
        pytest.param({"crv": "X25519"}, id="x25519"),
    ],
)
def test_a_private_key_that_is_not_ed25519_is_key_unsupported(
    override: dict[str, str],
) -> None:
    """``x`` and ``d`` stay a genuine, corresponding pair, so the key type is the only
    thing left that can be refused."""
    private, _ = generate_signing_key()
    assert (
        _reason(lambda: sign_manifest(MANIFEST, {**private, **override}))
        == "key-unsupported"
    )


@pytest.mark.parametrize(
    ("member", "value"),
    [
        pytest.param("x", None, id="x-null"),
        pytest.param("x", 7, id="x-not-a-string"),
        pytest.param("x", "!" * 43, id="x-not-base64url"),
        pytest.param("d", "*" * 43, id="d-not-base64url"),
        pytest.param("x", "AAAA", id="x-not-32-octets"),
    ],
)
def test_a_key_member_that_is_not_32_base64url_octets_is_key_unsupported(
    member: str, value: object
) -> None:
    """§9 step 1. A key member that does not decode is a bad KEY, so the verdict is
    ``key-unsupported`` — never ``base64url-invalid``, which belongs to §8 step 2's two
    ENVELOPE members, and a signer that has produced no envelope cannot owe it.
    Mirrors TypeScript's "a key whose x or d is not base64url at all"."""
    private, _ = generate_signing_key()
    assert (
        _reason(lambda: sign_manifest(MANIFEST, {**private, member: value}))
        == "key-unsupported"
    )


@pytest.mark.parametrize(
    "shape",
    [
        pytest.param({"publisher": None}, id="publisher-null"),
        pytest.param({"publisher": []}, id="publisher-list"),
        pytest.param({"publisher": "example"}, id="publisher-string"),
        pytest.param({"publisher": {"id": 7}}, id="publisher-id-not-a-string"),
        pytest.param({"publisher": {"id": ""}}, id="publisher-id-empty"),
        pytest.param({"signature": None}, id="envelope-null"),
        pytest.param({"signature": []}, id="envelope-list"),
        pytest.param({"signature": "protected.signature"}, id="envelope-string"),
    ],
)
def test_every_malformed_publisher_or_envelope_shape_is_envelope_malformed(
    shape: dict[str, object],
) -> None:
    """§8 step 1, mirroring TypeScript's test of the same name. Each shape replaces one
    member of an otherwise valid signed manifest, so the shape is the only fault."""
    private, public = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    assert (
        _reason(lambda: verify_manifest_signature({**signed, **shape}, [public]))
        == "envelope-malformed"
    )


def test_a_selected_key_whose_x_is_not_base64url_is_key_unsupported() -> None:
    """§8 step 7 decodes the KEY, so an unreadable ``x`` is ``key-unsupported`` rather
    than step 2's ``base64url-invalid``. The thumbprint never decodes ``x``, which is
    what lets such a key be the one a ``kid`` selects. Mirrors the TypeScript case."""
    unreadable: Jwk = {"kty": "OKP", "crv": "Ed25519", "x": "!" * 43}
    header = encode_protected_header(
        {"alg": "EdDSA", "kid": jwk_thumbprint(unreadable)}
    )
    manifest = {**MANIFEST, "signature": {"protected": header, "signature": "A" * 86}}
    assert (
        _reason(lambda: verify_manifest_signature(manifest, [unreadable]))
        == "key-unsupported"
    )


@pytest.mark.parametrize("junk", [None, [], "manifest", 7])
def test_a_non_mapping_manifest_is_envelope_malformed(junk: object) -> None:
    """§8 step 1 settles the manifest itself before any member is read.

    Reading ``publisher`` off ``None`` raises a bare ``TypeError``, which escapes §10's
    closed set of ten tokens entirely.
    """
    _, public = generate_signing_key()
    assert (
        _reason(
            lambda: verify_manifest_signature(junk, [public])  # type: ignore[arg-type]
        )
        == "envelope-malformed"
    )


def test_an_empty_trusted_set_is_kid_unknown() -> None:
    private, _ = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    assert _reason(lambda: verify_manifest_signature(signed, [])) == "kid-unknown"


def test_a_malformed_key_is_skipped_rather_than_fatal() -> None:
    """§8 step 6 skips a key it cannot thumbprint: a malformed entry in a rotation set
    must not make every signature under that publisher unverifiable."""
    private, public = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    junk: Jwk = {"kty": "OKP", "crv": "Ed25519"}
    verify_manifest_signature(signed, [junk, public])


def test_a_key_that_did_not_sign_it_is_kid_unknown() -> None:
    private_a, _ = generate_signing_key()
    _, public_b = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private_a)}
    assert (
        _reason(lambda: verify_manifest_signature(signed, [public_b])) == "kid-unknown"
    )


def test_a_tampered_signature_fails() -> None:
    private, public = generate_signing_key()
    envelope = sign_manifest(MANIFEST, private)
    raw = bytearray(base64url_decode(envelope["signature"]))
    raw[0] ^= 0x01
    tampered = {**envelope, "signature": base64url_encode(bytes(raw))}
    signed = {**MANIFEST, "signature": tampered}
    assert (
        _reason(lambda: verify_manifest_signature(signed, [public]))
        == "signature-invalid"
    )


def test_a_tampered_payload_fails() -> None:
    private, public = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    mutated = {**signed, "publisher": {"id": "someone-else"}}
    assert (
        _reason(lambda: verify_manifest_signature(mutated, [public]))
        == "signature-invalid"
    )


def test_canonicalization_failure_carries_its_reason() -> None:
    """§10: ``canonicalization-failed`` wraps ``canonical-json.md`` §9's closed set of
    five rather than absorbing it, so the underlying reason travels alongside."""
    private, public = generate_signing_key()
    signed = {**MANIFEST, "signature": sign_manifest(MANIFEST, private)}
    with pytest.raises(SignatureError) as excinfo:
        verify_manifest_signature({**signed, "bad": float("inf")}, [public])
    assert excinfo.value.reason == "canonicalization-failed"
    assert excinfo.value.canonicalization_reason == "number-out-of-range"
