/** Calls into the modules behind the root entry point. */

import { MANIFEST } from "./manifest.mjs";

export const ROOT_CALLS = [
  {
    module: "crypto/verify-signature",
    run: (sdk) => {
      const { privkey, pubkey } = sdk.generateEd25519Keypair();
      if (privkey.length !== 32 || pubkey.length !== 32) {
        throw new Error(`expected 32-byte keys, got ${privkey.length}/${pubkey.length}`);
      }
    },
  },
  {
    module: "crypto/canonical-json",
    run: (sdk) => {
      const bytes = sdk.canonicalizeManifest(MANIFEST);
      if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
        throw new Error(`canonicalizeManifest did not return canonical bytes: ${bytes}`);
      }
    },
  },
  {
    module: "crypto/jwt",
    run: (sdk) => {
      const encoded = sdk.base64UrlJson({ a: 1 });
      if (typeof encoded !== "string" || encoded.length === 0) {
        throw new Error(`base64UrlJson returned an unexpected value: ${encoded}`);
      }
    },
  },
  {
    module: "crypto/service-account-token",
    run: (sdk) => {
      const result = sdk.parseServiceAccountJson("{}");
      if (result !== null) throw new Error(`expected null for an empty object, got ${result}`);
    },
  },
  {
    module: "crypto/app-store-connect-jwt",
    // ES256 = ECDSA over P-256 (see the module's own docstring), and it takes a `.p8`
    // PEM — nothing Apple-issued. An ephemeral EC P-256 key generated on the spot satisfies
    // it, so this can be a real call rather than an existence check.
    run: async (sdk) => {
      const { generateKeyPairSync } = await import("node:crypto");
      const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
      const privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" });
      const jwt = sdk.signAppStoreConnectJwt(
        { issuerId: "smoke-issuer", keyId: "smoke-key", privateKeyPem },
        1_700_000_000_000,
      );
      if (jwt.split(".").length !== 3) throw new Error(`expected a three-part JWT, got ${jwt}`);
    },
  },
  {
    module: "icalendar",
    run: (sdk) => {
      const events = sdk.parseICalendar(
        "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:1\r\nSUMMARY:x\r\nEND:VEVENT\r\nEND:VCALENDAR",
      );
      if (events.length !== 1) throw new Error(`expected 1 event, got ${events.length}`);
    },
  },
  {
    module: "data-profile/index",
    run: (sdk) => {
      const cols = sdk.parseCsvHeader("a,b,c");
      if (cols.length !== 3) throw new Error(`expected 3 columns, got ${cols.length}`);
      if (sdk.jsKind(1) !== "number") throw new Error("jsKind misreported a number");
    },
  },
  {
    module: "item-types",
    run: (sdk) => {
      if (!sdk.isKnownItemType("file")) throw new Error("isKnownItemType rejected 'file'");
      if (sdk.KNOWN_ITEM_TYPES.length === 0) throw new Error("KNOWN_ITEM_TYPES is empty");
    },
  },
  {
    module: "flux-cd/index",
    run: (sdk) => {
      if (sdk.trimTrailingSlash("https://x/") !== "https://x") throw new Error("bad trim");
      if (sdk.FLUX_KINDS.length === 0) throw new Error("FLUX_KINDS is empty");
    },
  },
  {
    module: "storybook/index",
    run: (sdk) => {
      if (!Array.isArray(sdk.parseStorybookIndex({}))) throw new Error("expected an array");
    },
  },
  {
    module: "jmap-fastmail/index",
    run: (sdk) => {
      if (typeof sdk.capPreview("hello") !== "string") throw new Error("expected a string");
    },
  },
  {
    module: "distribution-channel",
    run: (sdk) => {
      if (typeof sdk.channelUpgradeHint("homebrew") !== "string") {
        throw new Error("expected a string hint");
      }
    },
  },
  {
    module: "audit-logger",
    run: async (sdk) => {
      const seen = [];
      const logger = sdk.createScopedAuditLogger("smoke", async (action) => void seen.push(action));
      await logger.log("smoke.action", {});
      if (seen[0] !== "smoke:smoke.action") throw new Error(`unexpected action ${seen[0]}`);
    },
  },
  {
    module: "hitl-request",
    run: (sdk) => {
      if (!sdk.isHitlRequest({ actionId: "a", summary: "b" }))
        throw new Error("rejected a valid request");
    },
  },
  {
    module: "agents/brief-guards",
    run: (sdk) => {
      if (sdk.isExpertBrief({}) !== false) throw new Error("accepted an empty object");
    },
  },
  {
    module: "agents/guard-factory",
    run: (sdk) => {
      const guard = sdk.createBriefGuard("x", () => true);
      if (guard({}) !== false) throw new Error("createBriefGuard accepted an object with no kind");
    },
  },
  {
    module: "agents/agent-names",
    run: (sdk) => {
      if (sdk.AGENT_NAMES.length === 0) throw new Error("empty");
    },
  },
  { module: "agents/brief-types", run: () => {} },
  { module: "agents/brief-composites", run: () => {} },
  { module: "types", run: () => {} },
  {
    module: "server",
    run: (sdk) => {
      const server = new sdk.NimbusExtensionServer({ manifest: MANIFEST });
      server.start();
    },
  },
  {
    module: "contract-tests",
    run: async (sdk) => {
      await sdk.runContractTests(MANIFEST);
    },
  },
  {
    module: "contract-version",
    run: (sdk) => {
      const result = sdk.negotiateContractVersion(sdk.CONTRACT_VERSIONS, ["1"]);
      if (!result.ok || result.version !== "1") {
        throw new Error(`unexpected negotiation result: ${JSON.stringify(result)}`);
      }
    },
  },
];
