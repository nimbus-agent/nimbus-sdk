# @nimbus-dev/sdk — Changelog

## [4.3.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v4.2.0...typescript-v4.3.0) (2026-12-29)


### Features

* **connector-kit:** add timeoutMs option to makeRestFetcher ([#334](https://github.com/nimbus-agent/nimbus-sdk/issues/334)) ([6a2e89d](https://github.com/nimbus-agent/nimbus-sdk/commit/6a2e89dc72d84b13ed9d7d4e491a61f4a3994622))

## [4.2.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v4.1.0...typescript-v4.2.0) (2026-12-28)


### Features

* **agents:** the standup brief names the pull requests the owner reviewed ([#341](https://github.com/nimbus-agent/nimbus-sdk/issues/341)) ([bebc2ec](https://github.com/nimbus-agent/nimbus-sdk/commit/bebc2ec76c48a946148a00e669dfe5d142ed0993))

## [4.1.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v4.0.0...typescript-v4.1.0) (2026-12-21)


### Features

* **agents:** the excellence brief's optional security lane ([#317](https://github.com/nimbus-agent/nimbus-sdk/issues/317)) ([dba4709](https://github.com/nimbus-agent/nimbus-sdk/commit/dba47096d7e53376cb7b9324b2064c4e639fb10b))


### Bug Fixes

* **crypto:** signManifest works on Bun 1.5 (import the seed as PKCS[#8](https://github.com/nimbus-agent/nimbus-sdk/issues/8)) ([#318](https://github.com/nimbus-agent/nimbus-sdk/issues/318)) ([6d0d617](https://github.com/nimbus-agent/nimbus-sdk/commit/6d0d61794eb7d36f9fbae256bf6d7634461fa17d))

## [4.0.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v3.1.0...typescript-v4.0.0) (2026-12-14)


### ⚠ BREAKING CHANGES

* **agents:** six more briefs join the roster, and the twelve match gateway 12.7.4 ([#315](https://github.com/nimbus-agent/nimbus-sdk/issues/315))

### Features

* **agents:** six more briefs join the roster, and the twelve match gateway 12.7.4 ([#315](https://github.com/nimbus-agent/nimbus-sdk/issues/315)) ([26efc90](https://github.com/nimbus-agent/nimbus-sdk/commit/26efc90450c72dc7d198d9e3717664f98e6f6f81))

## [3.1.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v3.0.0...typescript-v3.1.0) (2026-12-10)


### Features

* manifests may declare permissions as a { network, filesystem } object (RFC-0024) ([#307](https://github.com/nimbus-agent/nimbus-sdk/issues/307)) ([d06e4b8](https://github.com/nimbus-agent/nimbus-sdk/commit/d06e4b8773a7451d59af94470a83ccf0e600d035))

## [3.0.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v2.3.0...typescript-v3.0.0) (2026-12-06)


### ⚠ BREAKING CHANGES

* a desktop distribution channel read from a nimbus-channel marker ([#302](https://github.com/nimbus-agent/nimbus-sdk/issues/302))

### Features

* a desktop distribution channel read from a nimbus-channel marker ([#302](https://github.com/nimbus-agent/nimbus-sdk/issues/302)) ([5c13b6d](https://github.com/nimbus-agent/nimbus-sdk/commit/5c13b6de07ec9af6174272c2eeb09d0c8db3aa1b))

## [2.3.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v2.2.0...typescript-v2.3.0) (2026-11-16)


### Features

* **sdk:** the MCP server layer tells a tool-set function which request it is answering and what that client declared ([#297](https://github.com/nimbus-agent/nimbus-sdk/issues/297)) ([6a38242](https://github.com/nimbus-agent/nimbus-sdk/commit/6a38242dbaceaf2b3dca56f2b5b34b15bdda8fcb))

## [2.2.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v2.1.0...typescript-v2.2.0) (2026-11-16)


### Features

* **sdk:** a tool handler can ask the client for input, in both MCP eras, with a sealed request state ([#296](https://github.com/nimbus-agent/nimbus-sdk/issues/296)) ([fbf4a24](https://github.com/nimbus-agent/nimbus-sdk/commit/fbf4a24fac04d1d7ada14a692c57e78e910520f1))
* **sdk:** add an MCP server layer for stdio that serves two protocol eras (RFC-0021) ([#293](https://github.com/nimbus-agent/nimbus-sdk/issues/293)) ([4c77da6](https://github.com/nimbus-agent/nimbus-sdk/commit/4c77da6ae86eeb6aee754fd301dc0ebf1735ea8a))

## [2.1.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v2.0.0...typescript-v2.1.0) (2026-10-20)


### Features

* **sync:** sync contract v1 and the manifest sync/credentials blocks ([#289](https://github.com/nimbus-agent/nimbus-sdk/issues/289)) ([489a34e](https://github.com/nimbus-agent/nimbus-sdk/commit/489a34ea96c4bf4c556ee74bda2b4b585996e991))

## [2.0.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.34.0...typescript-v2.0.0) (2026-09-07)


### ⚠ BREAKING CHANGES

* **agents:** glossary, decisions and ownership join the roster, with synthesis provenance ([#279](https://github.com/nimbus-agent/nimbus-sdk/issues/279))

### Features

* **agents:** glossary, decisions and ownership join the roster, with synthesis provenance ([#279](https://github.com/nimbus-agent/nimbus-sdk/issues/279)) ([7865eaa](https://github.com/nimbus-agent/nimbus-sdk/commit/7865eaa82f1915aefc718f92350ca285d9eaabe7))

## [1.34.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.33.0...typescript-v1.34.0) (2026-09-06)


### Features

* **signing:** Python's Ed25519, and the last three deferred conformance kinds ([#274](https://github.com/nimbus-agent/nimbus-sdk/issues/274)) ([90a2c30](https://github.com/nimbus-agent/nimbus-sdk/commit/90a2c300a9d6c64053f24ca68cc22ed387dcbb31))

## [1.33.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.32.0...typescript-v1.33.0) (2026-09-05)


### Features

* **signing:** the detached JWS manifest signature envelope ([#270](https://github.com/nimbus-agent/nimbus-sdk/issues/270)) ([b51c042](https://github.com/nimbus-agent/nimbus-sdk/commit/b51c0422c94694a14cac3ea3215dc6ddcb41c464))

## [1.32.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.31.0...typescript-v1.32.0) (2026-09-04)


### Features

* **signing:** specify manifest canonicalization and bind it in all three languages ([#265](https://github.com/nimbus-agent/nimbus-sdk/issues/265)) ([5535634](https://github.com/nimbus-agent/nimbus-sdk/commit/55356346644f1981d3c209aeeb215b95b479d0ba))


### Bug Fixes

* **internal:** scan whitespace by code point ([#269](https://github.com/nimbus-agent/nimbus-sdk/issues/269)) ([f109d2d](https://github.com/nimbus-agent/nimbus-sdk/commit/f109d2d8d436d07d332ed92feb811f2071806e6f))

## [1.31.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.30.1...typescript-v1.31.0) (2026-09-01)


### Features

* **agents:** a third why subject, and the expert query field its item arm needs ([#260](https://github.com/nimbus-agent/nimbus-sdk/issues/260)) ([1e507f8](https://github.com/nimbus-agent/nimbus-sdk/commit/1e507f8b083dc2e1fb2b6640ac629226decb1f44))
* **stability:** extending a declaration is adding, not breaking ([#261](https://github.com/nimbus-agent/nimbus-sdk/issues/261)) ([6028b6c](https://github.com/nimbus-agent/nimbus-sdk/commit/6028b6c494b0597583bcc78611a27447f9fa3a73))

## [1.30.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.30.0...typescript-v1.30.1) (2026-08-29)


### Bug Fixes

* **agents:** AGENT_NAMES documented itself as Nimbus's agent roster ([#254](https://github.com/nimbus-agent/nimbus-sdk/issues/254)) ([ea532c2](https://github.com/nimbus-agent/nimbus-sdk/commit/ea532c21fc3837ed3e496645ba4f1122ad213b54))

## [1.30.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.29.0...typescript-v1.30.0) (2026-08-28)


### Features

* **typescript:** promote jmap-fastmail to frozen ([#247](https://github.com/nimbus-agent/nimbus-sdk/issues/247)) ([b96069a](https://github.com/nimbus-agent/nimbus-sdk/commit/b96069ab871282d5a01af120e835aa1867c7ef83))

## [1.29.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.28.0...typescript-v1.29.0) (2026-08-28)


### Features

* **go:** the jmapfastmail package ([#244](https://github.com/nimbus-agent/nimbus-sdk/issues/244)) ([2fc1c64](https://github.com/nimbus-agent/nimbus-sdk/commit/2fc1c64beef64d0ce6e9d49f481990d7c587afce))

## [1.28.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.27.1...typescript-v1.28.0) (2026-08-28)


### Features

* **python:** nimbus_sdk.jmap_fastmail ([#239](https://github.com/nimbus-agent/nimbus-sdk/issues/239)) ([874e419](https://github.com/nimbus-agent/nimbus-sdk/commit/874e419dea3c2b3934b2379b121275da9ffc3fbe))

## [1.27.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.27.0...typescript-v1.27.1) (2026-08-28)


### Bug Fixes

* **typescript:** capPreview counts code points, not UTF-16 units ([#238](https://github.com/nimbus-agent/nimbus-sdk/issues/238)) ([c6e8e99](https://github.com/nimbus-agent/nimbus-sdk/commit/c6e8e9946b17dcbe5173efe28e23078adf67bc13))
* **typescript:** capPreview must not split a code point ([#235](https://github.com/nimbus-agent/nimbus-sdk/issues/235)) ([e67adf6](https://github.com/nimbus-agent/nimbus-sdk/commit/e67adf66682eee2f070d79a488f4a6222d5449dc))

## [1.27.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.26.1...typescript-v1.27.0) (2026-08-28)


### Features

* **go:** the icalendar package ([#227](https://github.com/nimbus-agent/nimbus-sdk/issues/227)) ([134be95](https://github.com/nimbus-agent/nimbus-sdk/commit/134be95b978639ec64f6901d07250f5a7b77cb98))
* **python:** nimbus_sdk.icalendar ([#224](https://github.com/nimbus-agent/nimbus-sdk/issues/224)) ([8141bf8](https://github.com/nimbus-agent/nimbus-sdk/commit/8141bf8f03644b4251907df58ffe3197984859b1))
* **typescript:** promote icalendar to frozen ([#229](https://github.com/nimbus-agent/nimbus-sdk/issues/229)) ([70809a2](https://github.com/nimbus-agent/nimbus-sdk/commit/70809a2c5ad6d125e3c9fb4937a101973794d409))

## [1.26.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.26.0...typescript-v1.26.1) (2026-08-28)


### Bug Fixes

* **typescript:** extractMailto must not index a case-folded copy ([#221](https://github.com/nimbus-agent/nimbus-sdk/issues/221)) ([8a9dc38](https://github.com/nimbus-agent/nimbus-sdk/commit/8a9dc38412b8f2167f12ca200ebd8d5407f8e97e))

## [1.26.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.25.0...typescript-v1.26.0) (2026-08-27)


### Features

* **typescript:** promote distribution-channel to frozen ([#214](https://github.com/nimbus-agent/nimbus-sdk/issues/214)) ([bf47c8d](https://github.com/nimbus-agent/nimbus-sdk/commit/bf47c8d841c559265261d2ab454808d40672fd1d))

## [1.25.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.24.0...typescript-v1.25.0) (2026-08-27)


### Features

* **go:** the distributionchannel package ([#212](https://github.com/nimbus-agent/nimbus-sdk/issues/212)) ([55a6306](https://github.com/nimbus-agent/nimbus-sdk/commit/55a630629df4ba86bc03731e689020849ea34855))

## [1.24.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.23.1...typescript-v1.24.0) (2026-08-27)


### Features

* **python:** nimbus_sdk.distribution_channel ([#208](https://github.com/nimbus-agent/nimbus-sdk/issues/208)) ([5120b3d](https://github.com/nimbus-agent/nimbus-sdk/commit/5120b3d083121bbef321ec194316c5b695d81ce8))

## [1.23.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.23.0...typescript-v1.23.1) (2026-08-27)


### Bug Fixes

* **typescript:** a failing injected realpath must not propagate ([#205](https://github.com/nimbus-agent/nimbus-sdk/issues/205)) ([5acf9e3](https://github.com/nimbus-agent/nimbus-sdk/commit/5acf9e3f4afa42e790cabe14d929b9dd13aefddc))

## [1.23.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.22.0...typescript-v1.23.0) (2026-08-27)


### Features

* **go:** the dataprofile package ([#195](https://github.com/nimbus-agent/nimbus-sdk/issues/195)) ([44dd002](https://github.com/nimbus-agent/nimbus-sdk/commit/44dd002c640ed4ab8fba06814928783cc9aa1c79))
* **typescript:** promote data-profile to frozen ([#198](https://github.com/nimbus-agent/nimbus-sdk/issues/198)) ([56442d6](https://github.com/nimbus-agent/nimbus-sdk/commit/56442d6b7f930244262f3a284e07b3e443fbb3c2))

## [1.22.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.21.0...typescript-v1.22.0) (2026-08-27)


### Features

* **python:** nimbus_sdk.data_profile ([#193](https://github.com/nimbus-agent/nimbus-sdk/issues/193)) ([986612e](https://github.com/nimbus-agent/nimbus-sdk/commit/986612ef1b3593714133dd9e51d0b67805ce7ae5))


### Bug Fixes

* **typescript:** firstLineAndRows returns 0 for empty input ([#190](https://github.com/nimbus-agent/nimbus-sdk/issues/190)) ([6e0dce2](https://github.com/nimbus-agent/nimbus-sdk/commit/6e0dce2cffa8d990ff9eae855b8394f825255e2d))

## [1.21.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.20.1...typescript-v1.21.0) (2026-08-25)


### Features

* tiered stability markers across all three bindings (RFC-0015) ([#175](https://github.com/nimbus-agent/nimbus-sdk/issues/175)) ([c85750a](https://github.com/nimbus-agent/nimbus-sdk/commit/c85750aa0b380a7b195c98a41727adfe3a82ccc7))

## [1.20.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.20.0...typescript-v1.20.1) (2026-08-25)


### Bug Fixes

* **diagnostics:** reject an own __proto__ member instead of silently dropping it ([#174](https://github.com/nimbus-agent/nimbus-sdk/issues/174)) ([a7e754b](https://github.com/nimbus-agent/nimbus-sdk/commit/a7e754b96d1a7e6251ffbb08baf127a6edb627ee))

## [1.20.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.19.0...typescript-v1.20.0) (2026-08-23)


### Features

* **spec:** a cross-language conformance matrix that proves per-case coverage ([#159](https://github.com/nimbus-agent/nimbus-sdk/issues/159)) ([21c46a6](https://github.com/nimbus-agent/nimbus-sdk/commit/21c46a648c4221b23994d5ce7fb4e580ad2499b6))

## [1.19.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.18.0...typescript-v1.19.0) (2026-08-20)


### Features

* **go:** add the Go SDK binding — Shipment 1 ([#135](https://github.com/nimbus-agent/nimbus-sdk/issues/135)) ([3848ad1](https://github.com/nimbus-agent/nimbus-sdk/commit/3848ad164024e117934249695c73d55cf30b68e5))

## [1.18.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.17.0...typescript-v1.18.0) (2026-08-19)


### Features

* **agents:** a why brief can name the pull request it is about ([#132](https://github.com/nimbus-agent/nimbus-sdk/issues/132)) ([7b63b90](https://github.com/nimbus-agent/nimbus-sdk/commit/7b63b9072ed56be45a31f4b7c7849128d6a08054))

## [1.17.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.16.0...typescript-v1.17.0) (2026-08-18)


### Features

* **connector-kit:** add the nimbus_sdk.connector_kit import root and specify URL resolution ([#126](https://github.com/nimbus-agent/nimbus-sdk/issues/126)) ([755dc8e](https://github.com/nimbus-agent/nimbus-sdk/commit/755dc8ed439c1b370ec5d4bf94c1538f4ecc5ea6))


### Bug Fixes

* **connector-kit:** `resolveUrlWithBase` decides absoluteness by RFC 3986 scheme rather
  than a `startsWith("http")` prefix test, and compares origins by the rule in
  `docs/spec/connector-kit/v1/url-resolution.md` §6 — default ports elided, IPv6 hosts
  bracketed, userinfo ignored. A legitimate relative path such as `httpdocs/x` no longer
  throws; `ftp://evil.com` is now rejected as cross-origin rather than concatenated into a
  malformed string; an absolute URL carrying a raw tab, LF or CR is now rejected rather
  than silently stripped and fetched. See RFC-0011 for the semver reasoning.
* **connector-kit:** close a bearer-token exfiltration hole in `resolveUrlWithBase`'s
  relative branch. Against a base with no trailing slash — the shape every configured
  `apiBase` actually has — a relative input beginning with `@` or `.` used to extend the
  authority once concatenated: `resolveUrlWithBase("https://api.example.com",
  "@evil.com/x")` returned `https://api.example.com@evil.com/x`, a URL whose host is
  `evil.com`, sending the connector's bearer token to the attacker. Pre-existing on `main`.
  The relative branch is now held to the same origin check the absolute branch already
  used; a relative input that would move the fetch off the base's origin is rejected as
  `cross-origin` instead of returned. One case changes verdict as a result:
  `resolveUrlWithBase("https://api.example.com", "httpdocs/x")` now throws `cross-origin`
  (host `api.example.comhttpdocs`) instead of returning
  `https://api.example.comhttpdocs/x`. See RFC-0011's addendum for the finding and the
  resolution.

## [1.16.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.15.0...typescript-v1.16.0) (2026-08-02)


### Features

* **diagnostics:** add the diagnostics / telemetry contract v0 ([#113](https://github.com/nimbus-agent/nimbus-sdk/issues/113)) ([86cec91](https://github.com/nimbus-agent/nimbus-sdk/commit/86cec914dd40866fad5adf200acb062c8e9d3489))

## [1.15.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.14.0...typescript-v1.15.0) (2026-08-02)


### Features

* **connector-kit:** export the connector search kit ([#111](https://github.com/nimbus-agent/nimbus-sdk/issues/111)) ([b920864](https://github.com/nimbus-agent/nimbus-sdk/commit/b920864254e5b38bb6980db0558c9c3f2bba6cb2))

## [1.14.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.13.0...typescript-v1.14.0) (2026-08-01)


### Features

* publish the connector scaffolder to npm ([#106](https://github.com/nimbus-agent/nimbus-sdk/issues/106)) ([8e609d6](https://github.com/nimbus-agent/nimbus-sdk/commit/8e609d62eb9879e1fec98405b3522cf0c1e279f0))

## [1.13.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.12.0...typescript-v1.13.0) (2026-08-01)


### Features

* generate connectors that actually run, in TypeScript and Python ([#95](https://github.com/nimbus-agent/nimbus-sdk/issues/95)) ([288f81f](https://github.com/nimbus-agent/nimbus-sdk/commit/288f81f4933a9d34e262c6fec8cc841235e6f34c))

## [1.12.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.11.1...typescript-v1.12.0) (2026-07-31)


### Features

* perform the contract-version handshake in both bindings ([#92](https://github.com/nimbus-agent/nimbus-sdk/issues/92)) ([5a95669](https://github.com/nimbus-agent/nimbus-sdk/commit/5a95669559a8b329d5494f9d20d59c2a60a5d24d))

## [1.11.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.11.0...typescript-v1.11.1) (2026-07-31)


### Bug Fixes

* **ipc:** strip a start-of-stream BOM the runtime may not strip ([#85](https://github.com/nimbus-agent/nimbus-sdk/issues/85)) ([98bc307](https://github.com/nimbus-agent/nimbus-sdk/commit/98bc307287c94cc7049c2dd73303b711bd02e009))

## [1.11.0](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.10.1...typescript-v1.11.0) (2026-07-31)


### Features

* **connector-kit:** publish the dependency-free MCP connector kit ([#78](https://github.com/nimbus-agent/nimbus-sdk/issues/78)) ([4b9d7bf](https://github.com/nimbus-agent/nimbus-sdk/commit/4b9d7bf3fa45260fe9f7a04ca8db904dd489d354))

## [1.10.1](https://github.com/nimbus-agent/nimbus-sdk/compare/typescript-v1.10.0...typescript-v1.10.1) (2026-07-30)


### Bug Fixes

* move the TypeScript SDK to sdks/typescript ([#70](https://github.com/nimbus-agent/nimbus-sdk/issues/70)) ([5fd7fe8](https://github.com/nimbus-agent/nimbus-sdk/commit/5fd7fe8b5745f655dcbfb309d1320d7b418c8706))

## [1.10.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.9.0...sdk-v1.10.0) (2026-07-30)


### Features

* contract-version negotiation (RFC-0005) ([#67](https://github.com/nimbus-agent/nimbus-sdk/issues/67)) ([5c7fa9d](https://github.com/nimbus-agent/nimbus-sdk/commit/5c7fa9daf027fc232faba725008717c7e41f9c9a))


### Bug Fixes

* **sdk:** trim blank edges in linear time instead of quadratic ([#65](https://github.com/nimbus-agent/nimbus-sdk/issues/65)) ([77fac41](https://github.com/nimbus-agent/nimbus-sdk/commit/77fac416aa1a97032a12d04a94e5d400eeef9238)), closes [#64](https://github.com/nimbus-agent/nimbus-sdk/issues/64)

## [1.9.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.8.1...sdk-v1.9.0) (2026-07-29)


### Features

* **sdk:** publish the sandbox probe protocol, with a decision-table corpus ([#61](https://github.com/nimbus-agent/nimbus-sdk/issues/61)) ([4a6eba1](https://github.com/nimbus-agent/nimbus-sdk/commit/4a6eba1c28712f22b3f61e845a1aef005ac584cf))

## [1.8.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.8.0...sdk-v1.8.1) (2026-07-28)


### Bug Fixes

* **test:** read both npm pack --json shapes, and say what npm printed ([#50](https://github.com/nimbus-agent/nimbus-sdk/issues/50)) ([b2443ac](https://github.com/nimbus-agent/nimbus-sdk/commit/b2443ac42ca55be9643e2064b99594afe96fed78))

## [1.8.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.7.1...sdk-v1.8.0) (2026-07-28)


### Features

* **testing:** let callers override the sandbox probe path ([#46](https://github.com/nimbus-agent/nimbus-sdk/issues/46)) ([6fbe4c5](https://github.com/nimbus-agent/nimbus-sdk/commit/6fbe4c520bb2f9f535745ed75305c4be124b1fb6))


### Bug Fixes

* **test:** give the npm pack guard its own timeout and one spawn ([#49](https://github.com/nimbus-agent/nimbus-sdk/issues/49)) ([ff20938](https://github.com/nimbus-agent/nimbus-sdk/commit/ff2093818352c5fe4ab05f0726aa183574ff1685))

## [1.7.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.7.0...sdk-v1.7.1) (2026-07-28)


### Bug Fixes

* make generateEd25519Keypair and the sandbox probe work from dist/ ([#40](https://github.com/nimbus-agent/nimbus-sdk/issues/40)) ([91e17d1](https://github.com/nimbus-agent/nimbus-sdk/commit/91e17d1a659f0b76309ac76394a0b8460522df34))

## [1.7.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.6.0...sdk-v1.7.0) (2026-07-26)


### Features

* lock the contract — API-surface guard, cross-OS CI, Node &gt;=22 ([#34](https://github.com/nimbus-agent/nimbus-sdk/issues/34)) ([c3eace7](https://github.com/nimbus-agent/nimbus-sdk/commit/c3eace7edd569e26ab4ccac1521c448d59315a66))

## [1.6.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.5.2...sdk-v1.6.0) (2026-07-24)


### Features

* promote the why types to the SDK (1.6.0) ([#28](https://github.com/nimbus-agent/nimbus-sdk/issues/28)) ([9569079](https://github.com/nimbus-agent/nimbus-sdk/commit/9569079fdfb0b0eb7ed2d01dc06db13ac5d53bb8))

## [1.5.2](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.5.1...sdk-v1.5.2) (2026-07-23)


### Bug Fixes

* **tsconfig:** put test files in the editor's project ([#26](https://github.com/nimbus-agent/nimbus-sdk/issues/26)) ([9cb3195](https://github.com/nimbus-agent/nimbus-sdk/commit/9cb31957bdb1c4d29db577945834970c50d3558e))

## [1.5.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.5.0...sdk-v1.5.1) (2026-07-23)


### Bug Fixes

* **ci:** retry the signature audit, not just the install ([#22](https://github.com/nimbus-agent/nimbus-sdk/issues/22)) ([0ff49ec](https://github.com/nimbus-agent/nimbus-sdk/commit/0ff49eccf3db5b962c48bfc85e7f699fd5ba3efe))
* **testing:** resolve the sandbox probe path lazily ([#25](https://github.com/nimbus-agent/nimbus-sdk/issues/25)) ([a6604a6](https://github.com/nimbus-agent/nimbus-sdk/commit/a6604a65ef88a111d6e257080ee8c5a2ee52db07))
* **types:** typecheck the test files ([#24](https://github.com/nimbus-agent/nimbus-sdk/issues/24)) ([343eb11](https://github.com/nimbus-agent/nimbus-sdk/commit/343eb110932b29af4b9897e775b3987288feb4be))

## [1.5.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.4.1...sdk-v1.5.0) (2026-07-23)


### Features

* **agents:** promote the composed brief types + guards; fix ESM entry points ([#20](https://github.com/nimbus-agent/nimbus-sdk/issues/20)) ([fecb0c2](https://github.com/nimbus-agent/nimbus-sdk/commit/fecb0c27f1189880f8f919632c58e03d577be243))

## [1.4.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.4.0...sdk-v1.4.1) (2026-07-22)


### Bug Fixes

* **sonar:** clear the 3 open SonarCloud issues ([#18](https://github.com/nimbus-agent/nimbus-sdk/issues/18)) ([e168f33](https://github.com/nimbus-agent/nimbus-sdk/commit/e168f339937319b5f2c63458735e7ddbbb4bb5a7))

## [1.4.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.3.0...sdk-v1.4.0) (2026-07-20)


### Features

* make NimbusItem.itemType the real, open item-type vocabulary ([#11](https://github.com/nimbus-agent/nimbus-sdk/issues/11)) ([679d84a](https://github.com/nimbus-agent/nimbus-sdk/commit/679d84aac094e29d5f3334f034303edc519f9bef))


### Bug Fixes

* correct the item-type vocabulary against the real gateway writers ([#13](https://github.com/nimbus-agent/nimbus-sdk/issues/13)) ([17081bf](https://github.com/nimbus-agent/nimbus-sdk/commit/17081bf20a032b22148f05294c9881488982263b))
* stop pinning package.json version to a literal in the identity check ([#15](https://github.com/nimbus-agent/nimbus-sdk/issues/15)) ([cd7ddad](https://github.com/nimbus-agent/nimbus-sdk/commit/cd7ddade964c89f8670c6faeb94554573882c509))

## [1.3.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdk-v1.3.0...sdk-v1.3.0) (2026-07-15)


### Features

* **apple:** iCloud Mail + Calendar connector (Phase 6 Slice 9-E) ([#711](https://github.com/nimbus-agent/nimbus-sdk/issues/711)) ([c32e67a](https://github.com/nimbus-agent/nimbus-sdk/commit/c32e67a0805bd38e27eb91422f2b84835e1ec6eb))
* **docs:** implement sub-project B docs publish design ([5bf532a](https://github.com/nimbus-agent/nimbus-sdk/commit/5bf532acdf27fc43c8f0e27732b3e3b6c3fbe10e))
* **docs:** Sub-project B - Docs Publish and Package READMEs ([178afc9](https://github.com/nimbus-agent/nimbus-sdk/commit/178afc97f7d646cef97bf5cd59a514f74ffaf151))
* implement CI pipeline infrastructure and initialize UI package scaffolding ([34faece](https://github.com/nimbus-agent/nimbus-sdk/commit/34faece32f92fc740b93a63bbdb8dcd0109b905b))
* **phase-4:** WS4 Release Infrastructure — signing, auto-update, Plugin API v1, LAN remote access ([6523a81](https://github.com/nimbus-agent/nimbus-sdk/commit/6523a811ab0fa91143a475e25f1ac8fc869e51cb))
* **sandbox:** T2 PR 1 — Sandbox PAL + 3-OS isolation + I15 ([e143401](https://github.com/nimbus-agent/nimbus-sdk/commit/e14340159622fcc26e290e5ed1ae813c08ee202b))
* **sdk:** freeze Plugin API v1 — CHANGELOG + contract tests + version 1.0.0 ([2cabfd0](https://github.com/nimbus-agent/nimbus-sdk/commit/2cabfd0822b7dccffc8bd14aeaa490007db884d2))
* **sdk:** Plugin API v1 — AuditLogger + HitlRequest ([84cf95b](https://github.com/nimbus-agent/nimbus-sdk/commit/84cf95baa15b65425c4794f1fa97a1bf0df568c8))
* **sdk:** runSandboxContractTests + probe (T2 PR 1) ([0751c22](https://github.com/nimbus-agent/nimbus-sdk/commit/0751c224941e245b80de39965105a366705e7b72))


### Bug Fixes

* add repository field to client, sdk, and root for npm provenance ([#633](https://github.com/nimbus-agent/nimbus-sdk/issues/633)) ([f0b1b23](https://github.com/nimbus-agent/nimbus-sdk/commit/f0b1b23bfb227ea0dd4921224226695dc09c5e32))
* **ci:** unblock cross-platform test suite + SonarCloud reliability gate ([70bb289](https://github.com/nimbus-agent/nimbus-sdk/commit/70bb289f04046e51b7043535aae32cf4d87ff16f))
* **coverage-floor:** Sonar new-code coverage — mirror local exemptions + lift sandbox-contract (PR [#329](https://github.com/nimbus-agent/nimbus-sdk/issues/329)) ([5a0857d](https://github.com/nimbus-agent/nimbus-sdk/commit/5a0857d159260c60f3ba4474c4fa722eb27f7eba))
* **docs:** fix README links and add lychee exclusion for nimbus-agent.dev ([ba62971](https://github.com/nimbus-agent/nimbus-sdk/commit/ba62971b0e1f036539b266aaab61ed71ab17f88a))
* **sdk:** drop .ts extension on testing/index re-export (T2 PR 1 CI) ([1f38c12](https://github.com/nimbus-agent/nimbus-sdk/commit/1f38c12c0415749955ea2851a7189175fd58ff32))
* **sdk:** make runContractTests async, use await form in contract tests ([11ca1e3](https://github.com/nimbus-agent/nimbus-sdk/commit/11ca1e37810b41a5b1164e5bef1f5c236c333bff))
* **sdk:** point published entry points at dist so the package is usable ([#637](https://github.com/nimbus-agent/nimbus-sdk/issues/637)) ([5ea6e2e](https://github.com/nimbus-agent/nimbus-sdk/commit/5ea6e2ecc7f700185c2e83c0620f6a2e0960f6a7))
* **sdk:** remove .ts extensions from audit-logger and hitl-request imports ([08a318c](https://github.com/nimbus-agent/nimbus-sdk/commit/08a318c3a2587b68c864c0277f6fe115cbe36952))
* **sonar:** clear the SonarCloud board — S5906 sweep + long-tail code smells ([#731](https://github.com/nimbus-agent/nimbus-sdk/issues/731)) ([7fcac9d](https://github.com/nimbus-agent/nimbus-sdk/commit/7fcac9d67b97cc9c56e68bdfbc869538c1114ce5))
* **ws4:** address second round of SonarCloud warnings ([e249585](https://github.com/nimbus-agent/nimbus-sdk/commit/e249585f191b09ede4d141df510460d71c3dedd5))


### Continuous Integration

* open release PR with RELEASE_PLEASE_PAT (org blocks GITHUB_TOKEN PRs) ([d0ef1bf](https://github.com/nimbus-agent/nimbus-sdk/commit/d0ef1bff8f823a89fb60e73ffd5811607cb2a8c7))

## [1.2.1](https://github.com/nimbus-agent/Nimbus/compare/sdk-v1.2.0...sdk-v1.2.1) (2026-06-23)


### Bug Fixes

* **sonar:** clear the SonarCloud board — S5906 sweep + long-tail code smells ([#731](https://github.com/nimbus-agent/Nimbus/issues/731)) ([3a87e54](https://github.com/nimbus-agent/Nimbus/commit/3a87e54a7335c1be87ecb582673183b242b97c88))

## [1.2.0](https://github.com/nimbus-agent/Nimbus/compare/sdk-v1.1.2...sdk-v1.2.0) (2026-06-22)


### Features

* **apple:** iCloud Mail + Calendar connector (Phase 6 Slice 9-E) ([#711](https://github.com/nimbus-agent/Nimbus/issues/711)) ([58c69e0](https://github.com/nimbus-agent/Nimbus/commit/58c69e09fba285b03b94eed60f69751103da1bf3))

## [1.1.2](https://github.com/nimbus-agent/Nimbus/compare/sdk-v1.1.1...sdk-v1.1.2) (2026-06-14)


### Bug Fixes

* add repository field to client, sdk, and root for npm provenance ([#633](https://github.com/nimbus-agent/Nimbus/issues/633)) ([f0e7f07](https://github.com/nimbus-agent/Nimbus/commit/f0e7f075d755c8b4a006911b513979f289fa192f))

## [1.1.1](https://github.com/nimbus-agent/Nimbus/compare/sdk-v1.1.0...sdk-v1.1.1) (2026-05-22)


### Bug Fixes

* **ci:** unblock cross-platform test suite + SonarCloud reliability gate ([c75dbab](https://github.com/nimbus-agent/Nimbus/commit/c75dbab037d98b9c51df38b0ea7769089c52418a))

## [1.1.0](https://github.com/nimbus-agent/Nimbus/compare/sdk-v1.0.0...sdk-v1.1.0) (2026-05-17)


### Features

* **sandbox:** T2 PR 1 — Sandbox PAL + 3-OS isolation + I15 ([e668244](https://github.com/nimbus-agent/Nimbus/commit/e668244a42858d810a4e82c777c5d9565ddc3a10))
* **sdk:** runSandboxContractTests + probe (T2 PR 1) ([633b464](https://github.com/nimbus-agent/Nimbus/commit/633b464336aa8196550d8db9748858317bb385dd))


### Bug Fixes

* **coverage-floor:** Sonar new-code coverage — mirror local exemptions + lift sandbox-contract (PR [#329](https://github.com/nimbus-agent/Nimbus/issues/329)) ([51b101e](https://github.com/nimbus-agent/Nimbus/commit/51b101e0c9c20462bbd7005bb863efe546647bb6))
* **sdk:** drop .ts extension on testing/index re-export (T2 PR 1 CI) ([51b218c](https://github.com/nimbus-agent/Nimbus/commit/51b218c981fec8189829fca29181c6fc0d729a30))

## 1.0.0 — 2026-04-19 — Plugin API v1 (stable)

First stable release. The following surface is frozen under semver — breaking changes require a major-version bump.

### Stable exports

| Export | Kind | Purpose |
|---|---|---|
| `ExtensionManifest` | type | Extension manifest shape |
| `NimbusItem` | type | Canonical item shape returned by connectors |
| `NimbusExtensionServer` | class | MCP server scaffolding for extensions |
| `MockGateway` | class | In-process Gateway stub for extension tests |
| `runContractTests` | function | Validates an extension against the v1 contract |
| `ExtensionContractError` | class | Thrown by `runContractTests` on violation |
| `AuditLogger` | type | Interface for scoped audit-log writes (new in v1) |
| `AuditEmit` | type | Function shape the Gateway injects (new in v1) |
| `createScopedAuditLogger` | function | Constructs a scoped logger (new in v1) |
| `HitlRequest` | type | Shape returned by a tool to request consent (new in v1) |
| `isHitlRequest` | function | Runtime type guard (new in v1) |

### Stability guarantee

- Removing any of the above exports requires a major version bump to v2.
- Adding a new required field to any v1 type requires a major version bump.
- Adding optional fields, new exports, or relaxing constraints is a minor bump.

### Out of scope for v1 (deferred)

- `NimbusTool`, `NimbusToolHandler`, `McpServerBuilder`, `ItemSchema`, `PersonSchema` — deferred until a real extension-author use case appears.
