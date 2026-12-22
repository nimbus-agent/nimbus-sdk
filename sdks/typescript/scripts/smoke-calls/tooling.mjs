/** Calls into the IPC, testing and connector-kit entry points. */

export const TOOLING_CALLS = [
  {
    module: "ipc/ndjson-line-reader",
    run: (_sdk, _testing, ipc) => {
      const reader = new ipc.NdjsonLineReader();
      const lines = reader.push(new TextEncoder().encode('{"a":1}\n'));
      if (lines.length !== 1) throw new Error(`expected 1 line, got ${lines.length}`);
    },
  },
  {
    module: "ipc/hello",
    run: (_sdk, _testing, ipc) => {
      const frame = ipc.encodeHello(["1"]);
      const parsed = ipc.parseHello(frame);
      if (!parsed.ok || parsed.contractVersions[0] !== "1") {
        throw new Error(`unexpected parseHello result: ${JSON.stringify(parsed)}`);
      }
    },
  },
  {
    module: "ipc/handshake",
    run: async (_sdk, _testing, ipc) => {
      // The io is two in-memory callbacks — no pipe, no socket — matching the module's own
      // "streams are injected, never opened" contract.
      const io = {
        read: async () => new TextEncoder().encode('{"nimbus":"hello","contractVersions":["1"]}\n'),
        write: async () => {},
      };
      const result = await ipc.performHandshake(io);
      if (!result.ok || result.version !== "1") {
        throw new Error(`unexpected performHandshake result: ${JSON.stringify(result)}`);
      }
    },
  },
  {
    module: "testing/diagnostics-assert",
    run: (_sdk, testing) => {
      // Must not throw: every result is `ok: true`.
      testing.expectNoRejectedDiagnostics([{ ok: true, line: "{}" }]);

      // Must throw: at least one result is `ok: false`, which is the entire point of the
      // helper — a call site that swallows this exception is the require()-in-a-function-
      // body failure mode this file exists to catch, applied to this module.
      let threw = false;
      try {
        testing.expectNoRejectedDiagnostics([
          { ok: false, reason: "invalid-field-value", path: "/fields/user" },
        ]);
      } catch {
        threw = true;
      }
      if (!threw) throw new Error("expectNoRejectedDiagnostics did not throw on a refusal");
    },
  },
  {
    module: "testing/index",
    run: async (_sdk, testing) => {
      const result = await new testing.MockGateway().callTool("x", {});
      if (typeof result !== "object" || result === null || Object.keys(result).length !== 0) {
        throw new Error(`callTool returned an unexpected value: ${JSON.stringify(result)}`);
      }
    },
  },
  {
    module: "testing/sandbox-contract",
    run: async (_sdk, testing) => {
      // Deliberately not spawned. Running the probe would pull process spawning and the
      // documented Windows platform asymmetry into a check that must stay deterministic
      // across the matrix — and its network probes skip on every platform anyway, so a
      // real run would be closer to vacuous than reassuring.
      //
      // Calling probePath() itself — rather than re-deriving its expected filename here —
      // is what proves the fix: a pure-string unit test of probeFileNameFor and a separate
      // file-existence assertion don't prove probePath() actually calls it against its own
      // import.meta.url. Importing the built dist/ module directly (not through the
      // package-name-resolved barrel, since probePath is deliberately not in the `testing`
      // barrel) and calling the real function closes that gap.
      const { existsSync } = await import("node:fs");
      const mod = await import(new URL("../../dist/testing/sandbox-contract.js", import.meta.url));
      const resolved = mod.probePath();
      if (!existsSync(resolved)) throw new Error(`probePath() → ${resolved} does not exist`);
      if (typeof testing.runSandboxContractTests !== "function") throw new Error("missing export");
    },
  },
  {
    module: "connector-kit/mcp-tool-kit",
    run: (_sdk, _testing, _ipc, connectorKit) => {
      const result = connectorKit.mcpJsonResult({ a: 1 });
      const expected = JSON.stringify({ a: 1 }, null, 2);
      if (result.content[0]?.text !== expected) {
        throw new Error(`mcpJsonResult produced an unexpected wrapper: ${JSON.stringify(result)}`);
      }
    },
  },
  {
    module: "connector-kit/fetch-bearer-json",
    run: (_sdk, _testing, _ipc, connectorKit) => {
      const resolved = connectorKit.resolveUrlWithBase("https://api.example.com", "/v1/x");
      if (resolved !== "https://api.example.com/v1/x") {
        throw new Error(`resolveUrlWithBase returned an unexpected value: ${resolved}`);
      }
    },
  },
  {
    module: "connector-kit/rest-tool-kit",
    run: (_sdk, _testing, _ipc, connectorKit) => {
      const fetcher = connectorKit.makeRestFetcher({
        apiBase: "https://api.example.com",
        token: "t",
      });
      if (typeof fetcher !== "function") {
        throw new Error("makeRestFetcher did not return a fetcher function");
      }
    },
  },
  {
    module: "connector-kit/search-filter",
    run: (_sdk, _testing, _ipc, connectorKit) => {
      const filter = connectorKit.makeQueryFilter(connectorKit.fieldsFromKeys(["name"]));
      const result = connectorKit.matchesResult(
        [{ name: "Revenue" }, { name: "Latency" }],
        filter,
        {
          query: "rev",
        },
      );
      const parsed = JSON.parse(result.content[0]?.text ?? "null");
      if (!Array.isArray(parsed?.matches) || parsed.matches.length !== 1) {
        throw new Error(`matchesResult produced an unexpected wrapper: ${JSON.stringify(result)}`);
      }
    },
  },
];
