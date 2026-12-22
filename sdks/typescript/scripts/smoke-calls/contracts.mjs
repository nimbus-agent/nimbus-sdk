/** Calls into the diagnostics, signing, sync and MCP server entry points. */

export const CONTRACT_CALLS = [
  {
    module: "diagnostics/event",
    run: (_sdk, _testing, _ipc, _connectorKit, diagnostics) => {
      const result = diagnostics.encodeDiagnostic({
        ts: "2026-08-01T12:00:00.000Z",
        level: "info",
        extensionId: "smoke",
        event: "smoke.run",
      });
      if (!result.ok) throw new Error(`encodeDiagnostic refused a valid event: ${result.reason}`);
    },
  },
  {
    module: "diagnostics/emitter",
    run: async (_sdk, _testing, _ipc, _connectorKit, diagnostics) => {
      const lines = [];
      const emitter = diagnostics.createEmitter("smoke", (line) => {
        lines.push(line);
      });
      if (typeof emitter.info !== "function") throw new Error("createEmitter returned no info()");
      const result = await emitter.info("smoke.run", { ts: "2026-08-01T12:00:00.000Z" });
      if (!result.ok || lines.length !== 1) {
        throw new Error(`createEmitter's info() did not emit a line: ${JSON.stringify(result)}`);
      }
    },
  },
  {
    module: "signing/canonical-json",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, signing) => {
      const text = new TextDecoder().decode(
        signing.canonicalizeManifest({ b: 1, a: 2, signature: "dropped" }),
      );
      if (text !== '{"a":2,"b":1}') {
        throw new Error(`canonicalizeManifest produced ${text}`);
      }
    },
  },
  {
    module: "signing/base64url",
    // "QR" is the whole reason this codec is hand-rolled: Node's Buffer, CPython's base64
    // and Go's base64.RawURLEncoding all decode it to the same 0x41 as "QQ", silently
    // discarding non-zero trailing bits. Rejecting it is the behaviour worth executing.
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, signing) => {
      const encoded = signing.base64urlEncode(new Uint8Array([0x41]));
      if (encoded !== "QQ") throw new Error(`base64urlEncode produced ${encoded}`);
      const bytes = signing.base64urlDecode(encoded);
      if (bytes.length !== 1 || bytes[0] !== 0x41) {
        throw new Error(`base64urlDecode produced ${JSON.stringify([...bytes])}`);
      }
      let rejected = false;
      try {
        signing.base64urlDecode("QR");
      } catch (err) {
        rejected = err?.reason === "base64url-invalid";
      }
      if (!rejected) throw new Error('base64urlDecode accepted "QR" — trailing bits unchecked');
    },
  },
  {
    module: "signing/errors",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, signing) => {
      if (signing.SIGNATURE_REASONS.length !== 10) {
        throw new Error(`SIGNATURE_REASONS has ${signing.SIGNATURE_REASONS.length} tokens, not 10`);
      }
      const error = new signing.SignatureError("canonicalization-failed", {
        canonicalizationReason: "non-integer-number",
      });
      if (error.reason !== "canonicalization-failed" || !(error instanceof Error)) {
        throw new Error(`SignatureError did not carry its reason: ${error.reason}`);
      }
      if (error.canonicalizationReason !== "non-integer-number") {
        throw new Error("SignatureError dropped the wrapped canonicalization reason");
      }
    },
  },
  {
    module: "signing/jwk",
    // RFC 8037 §A.3's key, and its RFC 7638 thumbprint. Pinned rather than merely
    // length-checked: a thumbprint that is deterministic but wrong still selects no key.
    run: async (_sdk, _testing, _ipc, _connectorKit, _diagnostics, signing) => {
      const thumbprint = await signing.jwkThumbprint({
        kty: "OKP",
        crv: "Ed25519",
        x: "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo",
        kid: "ignored — RFC 7638 hashes only crv, kty and x",
      });
      if (thumbprint !== "kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k") {
        throw new Error(`jwkThumbprint produced ${thumbprint}`);
      }
    },
  },
  {
    module: "signing/jws",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, signing) => {
      const kid = "kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k";
      const encoded = signing.encodeProtectedHeader({ alg: "EdDSA", kid });
      const header = signing.parseProtectedHeader(encoded);
      if (header.kid !== kid || header.alg !== "EdDSA") {
        throw new Error(`parseProtectedHeader round trip lost members: ${JSON.stringify(header)}`);
      }
      const input = new TextDecoder().decode(signing.signingInput(encoded, new Uint8Array([0x41])));
      if (input !== `${encoded}.QQ`) throw new Error(`signingInput produced ${input}`);
    },
  },
  {
    module: "signing/manifest-signature",
    // Keygen, sign and verify in one round trip — the only way to prove WebCrypto's
    // Ed25519 is reachable from the built dist/ under plain Node.
    run: async (_sdk, _testing, _ipc, _connectorKit, _diagnostics, signing) => {
      const { privateKey, publicKey } = await signing.generateSigningKey();
      const manifest = { id: "smoke-connector", version: "0.1.0", publisher: { id: "nimbus" } };
      const envelope = await signing.signManifest(manifest, privateKey);
      if (typeof envelope.protected !== "string" || typeof envelope.signature !== "string") {
        throw new Error(`signManifest produced ${JSON.stringify(envelope)}`);
      }
      await signing.verifyManifestSignature({ ...manifest, signature: envelope }, [publicKey]);

      let rejected = false;
      try {
        await signing.verifyManifestSignature(
          { ...manifest, version: "0.1.1", signature: envelope },
          [publicKey],
        );
      } catch (err) {
        rejected = err?.reason === "signature-invalid";
      }
      if (!rejected) throw new Error("verifyManifestSignature accepted a mutated manifest");
    },
  },
  {
    module: "sync/index",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, _signing, sync) => {
      if (sync.SYNC_TOOL_NAME !== "__nimbus_sync") {
        throw new Error(`SYNC_TOOL_NAME is ${sync.SYNC_TOOL_NAME}`);
      }
      const ok = sync.validateSyncResponse({
        status: "ok",
        items: [],
        cursor: null,
        hasMore: false,
      });
      if (!ok.ok) throw new Error(`validateSyncResponse refused a valid page: ${ok.reason}`);
      const bad = sync.validateSyncResponse({ status: "nope" });
      if (bad.ok) throw new Error("validateSyncResponse accepted an unknown status");
    },
  },
  {
    module: "mcp-server/protocol",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, _signing, _sync, mcpServer) => {
      if (mcpServer.MODERN_PROTOCOL_VERSION !== "2026-07-28") {
        throw new Error(`MODERN_PROTOCOL_VERSION is ${mcpServer.MODERN_PROTOCOL_VERSION}`);
      }
      if (!mcpServer.isMcpJsonObject({}) || mcpServer.isMcpJsonObject([])) {
        throw new Error("isMcpJsonObject does not tell an object from an array");
      }
    },
  },
  {
    module: "mcp-server/server",
    run: async (_sdk, _testing, _ipc, _connectorKit, _diagnostics, _signing, _sync, mcpServer) => {
      const server = mcpServer.createMcpServer({ name: "smoke", version: "1.0.0" });
      const sent = [];
      const connection = server.connect((message) => sent.push(message));
      await connection.receive({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-11-25" },
      });
      if (sent[0]?.result?.serverInfo?.name !== "smoke") {
        throw new Error(`initialize answered ${JSON.stringify(sent[0])}`);
      }
    },
  },
  {
    module: "mcp-server/stdio",
    run: async (_sdk, _testing, _ipc, _connectorKit, _diagnostics, _signing, _sync, mcpServer) => {
      const server = mcpServer.createMcpServer({ name: "smoke", version: "1.0.0" });
      const lines = [];
      const request =
        '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25"}}\n';
      async function* input() {
        yield new TextEncoder().encode(request);
      }
      await mcpServer.serveStdio(server, { input: input(), write: (line) => lines.push(line) });
      if (lines.length !== 1 || !lines[0].endsWith("\n")) {
        throw new Error(`serveStdio wrote ${JSON.stringify(lines)}`);
      }
    },
  },
  {
    module: "mcp-server/input",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, _signing, _sync, mcpServer) => {
      const question = mcpServer.inputRequired.elicit({
        message: "Proceed?",
        requestedSchema: { type: "object" },
      });
      const asked = mcpServer.inputRequired({ inputRequests: { confirm: question } });
      if (!(asked instanceof mcpServer.McpInputRequired)) {
        throw new Error("inputRequired did not return an McpInputRequired");
      }
      if (asked.inputRequests?.confirm?.params?.mode !== "form") {
        throw new Error(`inputRequired.elicit built ${JSON.stringify(question)}`);
      }
    },
  },
  {
    module: "mcp-server/state",
    run: (_sdk, _testing, _ipc, _connectorKit, _diagnostics, _signing, _sync, mcpServer) => {
      const key = new Uint8Array(32).fill(7);
      const binding = { principal: "smoke", requestDigest: mcpServer.requestDigest("t", { a: 1 }) };
      const sealed = mcpServer.sealState(key, { n: 1 }, { ...binding, ttlMs: 60_000 });
      const opened = mcpServer.openState(key, sealed, binding);
      if (opened?.n !== 1) throw new Error(`openState returned ${JSON.stringify(opened)}`);
      let reason;
      try {
        mcpServer.openState(key, sealed, { ...binding, principal: "other" });
      } catch (e) {
        reason = e instanceof mcpServer.McpStateError ? e.reason : String(e);
      }
      if (reason !== "mismatch") throw new Error(`another principal opened it: ${String(reason)}`);
    },
  },
];
