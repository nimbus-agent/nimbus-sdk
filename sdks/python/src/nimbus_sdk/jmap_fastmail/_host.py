"""The host spelling §5.2 compares an ``apiUrl`` by."""

from __future__ import annotations

from typing import Any

#: Unpublished -- no root's ``__all__`` names anything defined here -- but tiered all
#: the same, as ``_whitespace.py`` is.
__stability__ = "experimental"

#: §5.2 -- the ports omitted from a host because they are the scheme's default.
_DEFAULT_PORTS = {"https": 443, "http": 80}


def _host_key(split: Any) -> str:
    """§5.2's host: lowercased, no userinfo, default port omitted, IPv6 brackets kept.

    Spelled out rather than delegated, because the three languages' obvious accessors
    disagree three ways and a DIFFERENT pair agrees each time (§5.2's table).
    Specifically for Python: ``.netloc`` carries userinfo and raw case, and a bare
    ``.hostname`` + ``.port`` compose keeps a default ``:443`` -- which the reference
    drops -- and strips an IPv6 literal's brackets, yielding ``2001:db8::1:8443`` with
    nothing to mark where the address ends. Two of those three change the accept/reject
    VERDICT, not just the string.
    """
    host = (split.hostname or "").lower()
    if ":" in host:
        # An IPv6 literal. .hostname strips the brackets; the reference keeps them, and
        # without them the port is not separable from the address.
        host = f"[{host}]"
    port = split.port
    if port is not None and port != _DEFAULT_PORTS.get(split.scheme.lower()):
        host = f"{host}:{port}"
    return host
