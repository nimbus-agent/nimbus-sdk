// §8's verification: the order of its steps, key selection, and what it refuses.

package signing

import (
	"errors"
	"strings"
	"testing"
)

// TestVerificationOrdering is §8's order, which is the contract's principal security
// property: every ordering verifies the same VALID signatures, so only an invalid
// manifest can tell a conformant order from a non-conformant one.
func TestVerificationOrdering(t *testing.T) {
	document, _, public := signed(t)
	kid, err := JWKThumbprint(public)
	if err != nil {
		t.Fatalf("JWKThumbprint: %v", err)
	}
	// 86 base64url characters decode to 64 octets, so these envelopes reach step 10's
	// length check rather than tripping it early.
	garbage := strings.Repeat("A", 86)

	withEnvelope := func(header ProtectedHeader, extra map[string]any) map[string]any {
		protected, err := EncodeProtectedHeader(header)
		if err != nil {
			t.Fatalf("EncodeProtectedHeader: %v", err)
		}
		m := map[string]any{
			"id":        "com.example.demo",
			"version":   "1.0.0",
			"publisher": map[string]any{"id": "example"},
			"signature": map[string]any{"protected": protected, "signature": garbage},
		}
		for k, v := range extra {
			m[k] = v
		}
		return m
	}

	t.Run("an unknown kid beats a bogus alg", func(t *testing.T) {
		m := withEnvelope(ProtectedHeader{Alg: "ES256", Kid: "not-a-real-thumbprint"}, nil)
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "kid-unknown")
	})

	t.Run("a known kid with a bogus alg reaches alg-unsupported", func(t *testing.T) {
		m := withEnvelope(ProtectedHeader{Alg: "ES256", Kid: kid}, nil)
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "alg-unsupported")
	})

	t.Run("an absent alg is alg-unsupported, not protected-malformed", func(t *testing.T) {
		m := withEnvelope(ProtectedHeader{Kid: kid}, nil)
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "alg-unsupported")
	})

	t.Run("a bogus alg beats an uncanonicalizable manifest", func(t *testing.T) {
		m := withEnvelope(ProtectedHeader{Alg: "ES256", Kid: kid}, map[string]any{"bad": 1.5})
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "alg-unsupported")
	})

	t.Run("both members decode before either is parsed", func(t *testing.T) {
		// The only discriminating shape: protected must be VALID base64url whose bytes
		// are malformed JSON, while signature is invalid base64url. A lazy verifier —
		// decode protected, parse it, decode signature only when needed — answers
		// protected-malformed here, which is the natural way to write it and wrong.
		m := map[string]any{
			"publisher": map[string]any{"id": "example"},
			"signature": map[string]any{
				"protected": Base64URLEncode([]byte("{")),
				"signature": "AAAA=",
			},
		}
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "base64url-invalid")
	})

	t.Run("no signature member", func(t *testing.T) {
		m := map[string]any{"publisher": map[string]any{"id": "example"}}
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "envelope-malformed")
	})

	t.Run("no publisher id", func(t *testing.T) {
		m := map[string]any{}
		for k, v := range document {
			m[k] = v
		}
		m["publisher"] = map[string]any{}
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "envelope-malformed")
	})

	t.Run("an extra member in the signature object", func(t *testing.T) {
		envelope := document["signature"].(map[string]any)
		m := map[string]any{}
		for k, v := range document {
			m[k] = v
		}
		m["signature"] = map[string]any{
			"protected": envelope["protected"],
			"signature": envelope["signature"],
			"header":    "y",
		}
		assertReason(t, VerifyManifestSignature(m, []JWK{public}), "envelope-malformed")
	})

	t.Run("a nil manifest is envelope-malformed rather than a panic", func(t *testing.T) {
		assertReason(t, VerifyManifestSignature(nil, []JWK{public}), "envelope-malformed")
	})
}

func TestKeySelection(t *testing.T) {
	document, _, public := signed(t)

	t.Run("an empty trusted set is kid-unknown", func(t *testing.T) {
		assertReason(t, VerifyManifestSignature(document, nil), "kid-unknown")
	})

	t.Run("a malformed key is skipped rather than fatal", func(t *testing.T) {
		junk := JWK{Kty: "OKP", Crv: "Ed25519"}
		if err := VerifyManifestSignature(document, []JWK{junk, public}); err != nil {
			t.Fatalf("a rotation set with a malformed entry failed: %v", err)
		}
	})

	t.Run("an X25519 key that matches the kid is key-unsupported", func(t *testing.T) {
		x25519 := JWK{Kty: "OKP", Crv: "X25519", X: public.X}
		kid, err := JWKThumbprint(x25519)
		if err != nil {
			t.Fatalf("an X25519 key must be thumbprintable: %v", err)
		}
		protected, err := EncodeProtectedHeader(ProtectedHeader{Alg: "EdDSA", Kid: kid})
		if err != nil {
			t.Fatalf("EncodeProtectedHeader: %v", err)
		}
		m := map[string]any{
			"publisher": map[string]any{"id": "example"},
			"signature": map[string]any{
				"protected": protected,
				"signature": strings.Repeat("A", 86),
			},
		}
		assertReason(t, VerifyManifestSignature(m, []JWK{x25519}), "key-unsupported")
	})
}

func TestCanonicalizationFailuresAreWrapped(t *testing.T) {
	document, private, public := signed(t)
	document["bad"] = 1.5

	t.Run("verification carries the underlying reason", func(t *testing.T) {
		err := VerifyManifestSignature(document, []JWK{public})
		assertReason(t, err, "canonicalization-failed")
		var rejection *SignatureError
		if !errors.As(err, &rejection) {
			t.Fatalf("got %T", err)
		}
		if rejection.CanonicalizationReason != "non-integer-number" {
			t.Fatalf("canonicalization reason %q, want non-integer-number",
				rejection.CanonicalizationReason)
		}
		// §10 keeps the two closed sets independent: the underlying reason travels
		// ALONGSIDE the token rather than being reported as one of the ten. Unwrap is
		// what makes it reachable without parsing a message string.
		var underlying *CanonicalizationError
		if !errors.As(err, &underlying) {
			t.Fatalf("Unwrap does not reach the *CanonicalizationError")
		}
		if underlying.Reason != "non-integer-number" {
			t.Fatalf("underlying reason %q", underlying.Reason)
		}
	})

	t.Run("signing carries it too", func(t *testing.T) {
		err := VerifyManifestSignature(document, []JWK{public})
		assertReason(t, err, "canonicalization-failed")
		_, err = SignManifest(document, private)
		assertReason(t, err, "canonicalization-failed")
	})
}

// TestAProtectedMemberThatIsNotBase64URLIsBase64URLInvalid covers §8 step 2's first
// decode. The ordering test above makes the SIGNATURE member the invalid one; this makes
// it the protected member, with a signature member that would decode.
func TestAProtectedMemberThatIsNotBase64URLIsBase64URLInvalid(t *testing.T) {
	_, _, public := signed(t)
	m := map[string]any{
		"publisher": map[string]any{"id": "example"},
		"signature": map[string]any{"protected": "!!!!", "signature": strings.Repeat("A", 86)},
	}
	assertReason(t, VerifyManifestSignature(m, []JWK{public}), "base64url-invalid")
}
