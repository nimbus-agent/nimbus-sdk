// Reading the values a decoded JMAP document holds (§3, and §6.2's size).

package jmapfastmail

import "math"

// asRecord applies §3 — a non-null, non-array object, else an absence.
//
// Decoded JSON gives an object as map[string]any and an array as []any, so the type switch
// separates them for free. JavaScript needs an explicit Array.isArray arm because
// `typeof [] === "object"` there.
func asRecord(v any) map[string]any {
	if m, ok := v.(map[string]any); ok {
		return m
	}
	return nil
}

// asString applies §3 — a string that is NOT empty, else an absence.
//
// The empty-string rule is the one §3 predicts will be missed: throughout this package
// "absent" and "present but empty" are the same condition for a string field. The bool is
// the absence, because Go's zero value for a string is "" and that is a value §3 rejects.
func asString(v any) (string, bool) {
	s, ok := v.(string)
	if !ok || s == "" {
		return "", false
	}
	return s, true
}

// ptr returns a pointer to v.
func ptr(v string) *string { return &v }

// sizeBytes applies §6.2 — the size when it is a finite number, else an absence.
//
// Never zero for a non-finite input: §6.2 makes "no size" and "zero bytes" different answers.
// A JSON bool decodes to Go's bool rather than a number, so unlike Python there is no
// bool-is-an-int trap here — the type assertion excludes it.
func sizeBytes(v any) *float64 {
	f, ok := v.(float64)
	if !ok || math.IsNaN(f) || math.IsInf(f, 0) {
		return nil
	}
	return &f
}
