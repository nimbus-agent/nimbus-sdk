// What ValidateAPIURL is built from: §5.2's host spelling and the error a refusal is.

package jmapfastmail

import (
	"net/url"
	"strings"
)

// §5.2 — the ports omitted from a host because they are the scheme's default.
var defaultPorts = map[string]string{"https": "443", "http": "80"}

// apiURLError is a §5 rejection whose Error() is exactly the specified message.
type apiURLError struct{ msg string }

func (e *apiURLError) Error() string { return e.msg }

// Is reports ErrInvalidAPIURL so errors.Is works, without the sentinel appearing in the
// message a conformance case compares.
func (e *apiURLError) Is(target error) bool { return target == ErrInvalidAPIURL }

// hostKey applies §5.2's normalisation: lowercased, no userinfo, default port omitted, IPv6
// brackets kept.
//
// Spelled out rather than delegated, because the three languages' obvious accessors disagree
// three ways and a DIFFERENT pair agrees each time. Go's own hazard is CASE: url.URL.Host
// excludes userinfo and keeps brackets already, but does NOT lowercase — measured,
// https://API.Example.COM/ yields "API.Example.COM" — so a naive comparison rejects a
// candidate JavaScript and Python accept. Go also keeps a default :443 that the reference
// drops. Both of those change the accept/reject VERDICT, not merely the string.
func hostKey(u *url.URL) string {
	host := strings.ToLower(u.Hostname())
	if strings.Contains(host, ":") {
		// An IPv6 literal. Hostname() strips the brackets; without them the port is not
		// separable from the address.
		host = "[" + host + "]"
	}
	if port := u.Port(); port != "" && port != defaultPorts[strings.ToLower(u.Scheme)] {
		host += ":" + port
	}
	return host
}
