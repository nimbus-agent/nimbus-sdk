# Changelog

## [0.26.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.25.0...sdks/go/v0.26.0) (2026-12-11)


### Features

* manifests may declare permissions as a { network, filesystem } object (RFC-0024) ([#307](https://github.com/nimbus-agent/nimbus-sdk/issues/307)) ([d06e4b8](https://github.com/nimbus-agent/nimbus-sdk/commit/d06e4b8773a7451d59af94470a83ccf0e600d035))

## [0.25.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.24.0...sdks/go/v0.25.0) (2026-12-06)


### ⚠ BREAKING CHANGES

* a desktop distribution channel read from a nimbus-channel marker ([#302](https://github.com/nimbus-agent/nimbus-sdk/issues/302))

### Features

* a desktop distribution channel read from a nimbus-channel marker ([#302](https://github.com/nimbus-agent/nimbus-sdk/issues/302)) ([5c13b6d](https://github.com/nimbus-agent/nimbus-sdk/commit/5c13b6de07ec9af6174272c2eeb09d0c8db3aa1b))

## [0.24.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.23.0...sdks/go/v0.24.0) (2026-11-16)


### Features

* **sdk:** a tool handler can ask the client for input, in both MCP eras, with a sealed request state ([#296](https://github.com/nimbus-agent/nimbus-sdk/issues/296)) ([fbf4a24](https://github.com/nimbus-agent/nimbus-sdk/commit/fbf4a24fac04d1d7ada14a692c57e78e910520f1))
* **sdk:** add an MCP server layer for stdio that serves two protocol eras (RFC-0021) ([#293](https://github.com/nimbus-agent/nimbus-sdk/issues/293)) ([4c77da6](https://github.com/nimbus-agent/nimbus-sdk/commit/4c77da6ae86eeb6aee754fd301dc0ebf1735ea8a))
* **sdk:** the MCP server layer tells a tool-set function which request it is answering and what that client declared ([#297](https://github.com/nimbus-agent/nimbus-sdk/issues/297)) ([6a38242](https://github.com/nimbus-agent/nimbus-sdk/commit/6a38242dbaceaf2b3dca56f2b5b34b15bdda8fcb))

## [0.23.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.22.0...sdks/go/v0.23.0) (2026-10-20)


### Features

* **sync:** sync contract v1 and the manifest sync/credentials blocks ([#289](https://github.com/nimbus-agent/nimbus-sdk/issues/289)) ([489a34e](https://github.com/nimbus-agent/nimbus-sdk/commit/489a34ea96c4bf4c556ee74bda2b4b585996e991))

## [0.22.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.21.0...sdks/go/v0.22.0) (2026-09-06)


### Features

* **signing:** Python's Ed25519, and the last three deferred conformance kinds ([#274](https://github.com/nimbus-agent/nimbus-sdk/issues/274)) ([90a2c30](https://github.com/nimbus-agent/nimbus-sdk/commit/90a2c300a9d6c64053f24ca68cc22ed387dcbb31))

## [0.21.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.20.0...sdks/go/v0.21.0) (2026-09-05)


### Features

* **signing:** the detached JWS manifest signature envelope ([#270](https://github.com/nimbus-agent/nimbus-sdk/issues/270)) ([b51c042](https://github.com/nimbus-agent/nimbus-sdk/commit/b51c0422c94694a14cac3ea3215dc6ddcb41c464))

## [0.20.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.19.0...sdks/go/v0.20.0) (2026-09-03)


### Features

* **signing:** specify manifest canonicalization and bind it in all three languages ([#265](https://github.com/nimbus-agent/nimbus-sdk/issues/265)) ([5535634](https://github.com/nimbus-agent/nimbus-sdk/commit/55356346644f1981d3c209aeeb215b95b479d0ba))

## [0.19.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.18.0...sdks/go/v0.19.0) (2026-08-28)


### Features

* **go:** promote jmapfastmail to frozen ([#251](https://github.com/nimbus-agent/nimbus-sdk/issues/251)) ([21d76b4](https://github.com/nimbus-agent/nimbus-sdk/commit/21d76b4b2e49f36f55c76a7f87256d87256a79ba))

## [0.18.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.17.0...sdks/go/v0.18.0) (2026-08-28)


### Features

* **go:** the jmapfastmail package ([#244](https://github.com/nimbus-agent/nimbus-sdk/issues/244)) ([2fc1c64](https://github.com/nimbus-agent/nimbus-sdk/commit/2fc1c64beef64d0ce6e9d49f481990d7c587afce))

## [0.17.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.16.0...sdks/go/v0.17.0) (2026-08-28)


### Features

* **python:** nimbus_sdk.jmap_fastmail ([#239](https://github.com/nimbus-agent/nimbus-sdk/issues/239)) ([874e419](https://github.com/nimbus-agent/nimbus-sdk/commit/874e419dea3c2b3934b2379b121275da9ffc3fbe))


### Bug Fixes

* **typescript:** capPreview counts code points, not UTF-16 units ([#238](https://github.com/nimbus-agent/nimbus-sdk/issues/238)) ([c6e8e99](https://github.com/nimbus-agent/nimbus-sdk/commit/c6e8e9946b17dcbe5173efe28e23078adf67bc13))
* **typescript:** capPreview must not split a code point ([#235](https://github.com/nimbus-agent/nimbus-sdk/issues/235)) ([e67adf6](https://github.com/nimbus-agent/nimbus-sdk/commit/e67adf66682eee2f070d79a488f4a6222d5449dc))

## [0.16.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.15.0...sdks/go/v0.16.0) (2026-08-28)


### Features

* **go:** promote icalendar to frozen ([#232](https://github.com/nimbus-agent/nimbus-sdk/issues/232)) ([e3d7bdd](https://github.com/nimbus-agent/nimbus-sdk/commit/e3d7bdde026ae8994a080a006b28800db481e784))
* **go:** the icalendar package ([#227](https://github.com/nimbus-agent/nimbus-sdk/issues/227)) ([134be95](https://github.com/nimbus-agent/nimbus-sdk/commit/134be95b978639ec64f6901d07250f5a7b77cb98))

## [0.15.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.14.0...sdks/go/v0.15.0) (2026-08-28)


### Features

* **python:** nimbus_sdk.icalendar ([#224](https://github.com/nimbus-agent/nimbus-sdk/issues/224)) ([8141bf8](https://github.com/nimbus-agent/nimbus-sdk/commit/8141bf8f03644b4251907df58ffe3197984859b1))


### Bug Fixes

* **typescript:** extractMailto must not index a case-folded copy ([#221](https://github.com/nimbus-agent/nimbus-sdk/issues/221)) ([8a9dc38](https://github.com/nimbus-agent/nimbus-sdk/commit/8a9dc38412b8f2167f12ca200ebd8d5407f8e97e))

## [0.14.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.13.0...sdks/go/v0.14.0) (2026-08-27)


### Features

* **go:** promote distributionchannel to frozen ([#217](https://github.com/nimbus-agent/nimbus-sdk/issues/217)) ([d54d595](https://github.com/nimbus-agent/nimbus-sdk/commit/d54d5956e10d1d8776e3933fff3e919769d8d37c))

## [0.13.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.12.1...sdks/go/v0.13.0) (2026-08-27)


### Features

* **go:** the distributionchannel package ([#212](https://github.com/nimbus-agent/nimbus-sdk/issues/212)) ([55a6306](https://github.com/nimbus-agent/nimbus-sdk/commit/55a630629df4ba86bc03731e689020849ea34855))
* **python:** nimbus_sdk.distribution_channel ([#208](https://github.com/nimbus-agent/nimbus-sdk/issues/208)) ([5120b3d](https://github.com/nimbus-agent/nimbus-sdk/commit/5120b3d083121bbef321ec194316c5b695d81ce8))

## [0.12.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.12.0...sdks/go/v0.12.1) (2026-08-27)


### Bug Fixes

* **typescript:** a failing injected realpath must not propagate ([#205](https://github.com/nimbus-agent/nimbus-sdk/issues/205)) ([5acf9e3](https://github.com/nimbus-agent/nimbus-sdk/commit/5acf9e3f4afa42e790cabe14d929b9dd13aefddc))

## [0.12.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.11.0...sdks/go/v0.12.0) (2026-08-27)


### Features

* **go:** promote dataprofile to frozen ([#201](https://github.com/nimbus-agent/nimbus-sdk/issues/201)) ([67c69ca](https://github.com/nimbus-agent/nimbus-sdk/commit/67c69ca16f09ea405035cbaee8a58e4e6af33772))

## [0.11.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.10.0...sdks/go/v0.11.0) (2026-08-27)


### Features

* **go:** the dataprofile package ([#195](https://github.com/nimbus-agent/nimbus-sdk/issues/195)) ([44dd002](https://github.com/nimbus-agent/nimbus-sdk/commit/44dd002c640ed4ab8fba06814928783cc9aa1c79))

## [0.10.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.9.0...sdks/go/v0.10.0) (2026-08-27)


### Features

* **python:** nimbus_sdk.data_profile ([#193](https://github.com/nimbus-agent/nimbus-sdk/issues/193)) ([986612e](https://github.com/nimbus-agent/nimbus-sdk/commit/986612ef1b3593714133dd9e51d0b67805ce7ae5))


### Bug Fixes

* **typescript:** firstLineAndRows returns 0 for empty input ([#190](https://github.com/nimbus-agent/nimbus-sdk/issues/190)) ([6e0dce2](https://github.com/nimbus-agent/nimbus-sdk/commit/6e0dce2cffa8d990ff9eae855b8394f825255e2d))

## [0.9.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.8.2...sdks/go/v0.9.0) (2026-08-25)


### Features

* tiered stability markers across all three bindings (RFC-0015) ([#175](https://github.com/nimbus-agent/nimbus-sdk/issues/175)) ([c85750a](https://github.com/nimbus-agent/nimbus-sdk/commit/c85750aa0b380a7b195c98a41727adfe3a82ccc7))

## [0.8.2](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.8.1...sdks/go/v0.8.2) (2026-08-25)


### Bug Fixes

* **diagnostics:** reject an own __proto__ member instead of silently dropping it ([#174](https://github.com/nimbus-agent/nimbus-sdk/issues/174)) ([a7e754b](https://github.com/nimbus-agent/nimbus-sdk/commit/a7e754b96d1a7e6251ffbb08baf127a6edb627ee))

## [0.8.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.8.0...sdks/go/v0.8.1) (2026-08-23)


### Bug Fixes

* **go:** redact the URL error fields, and reject a nil tool handler ([#169](https://github.com/nimbus-agent/nimbus-sdk/issues/169)) ([16563c8](https://github.com/nimbus-agent/nimbus-sdk/commit/16563c875fce38b40bd34991be22ef78c67cd80a))

## [0.8.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.7.0...sdks/go/v0.8.0) (2026-08-23)


### Features

* **go:** connector-kit transport, tool router and REST factories ([#166](https://github.com/nimbus-agent/nimbus-sdk/issues/166)) ([2517a98](https://github.com/nimbus-agent/nimbus-sdk/commit/2517a98ba3e880c56fb3bda5f3d43e6f2a74fd7b))

## [0.7.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.6.1...sdks/go/v0.7.0) (2026-08-23)


### Features

* **spec:** a cross-language conformance matrix that proves per-case coverage ([#159](https://github.com/nimbus-agent/nimbus-sdk/issues/159)) ([21c46a6](https://github.com/nimbus-agent/nimbus-sdk/commit/21c46a648c4221b23994d5ce7fb4e580ad2499b6))

## [0.6.1](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.6.0...sdks/go/v0.6.1) (2026-08-22)


### Bug Fixes

* **go:** replace an invalidated UTF-8 prefix with one U+FFFD, not one per octet ([#155](https://github.com/nimbus-agent/nimbus-sdk/issues/155)) ([a7ba675](https://github.com/nimbus-agent/nimbus-sdk/commit/a7ba675138d07df44656ecc25f85d2ff8812fbea))

## [0.6.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.5.0...sdks/go/v0.6.0) (2026-08-22)


### Features

* **go:** report the module's own version as contract.SDKVersion (Shipment 2d) ([#151](https://github.com/nimbus-agent/nimbus-sdk/issues/151)) ([e3e1a04](https://github.com/nimbus-agent/nimbus-sdk/commit/e3e1a04b3a66e340efb404ac590280c3928057bf))

## [0.5.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.4.0...sdks/go/v0.5.0) (2026-08-21)


### Features

* **go:** bind the connector kit and execute the url-resolution corpus (Shipment 2c) ([#148](https://github.com/nimbus-agent/nimbus-sdk/issues/148)) ([baaf365](https://github.com/nimbus-agent/nimbus-sdk/commit/baaf365b680b05a08f0d1f07cf70f7a98e1462be))

## [0.4.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.3.0...sdks/go/v0.4.0) (2026-08-20)


### Features

* **go:** bind the diagnostics contract and execute its corpus (Shipment 2b) ([#146](https://github.com/nimbus-agent/nimbus-sdk/issues/146)) ([3fb2fca](https://github.com/nimbus-agent/nimbus-sdk/commit/3fb2fca67c29fa15162c9a57de15ff21b447f0c1))

## [0.3.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.2.0...sdks/go/v0.3.0) (2026-08-20)


### Features

* **go:** perform the contract-version handshake (Shipment 2a) ([#144](https://github.com/nimbus-agent/nimbus-sdk/issues/144)) ([3deb666](https://github.com/nimbus-agent/nimbus-sdk/commit/3deb666ad28ec42174c7cef68948efe8feb8f046))

## [0.2.0](https://github.com/nimbus-agent/nimbus-sdk/compare/sdks/go/v0.1.0...sdks/go/v0.2.0) (2026-08-20)


### Features

* **go:** bind the NDJSON line reader and execute the framing corpus ([#141](https://github.com/nimbus-agent/nimbus-sdk/issues/141)) ([f4a6579](https://github.com/nimbus-agent/nimbus-sdk/commit/f4a65797e8fcc70a6947882a886d4aef25fa33fc))

## 0.1.0 (2026-08-20)


### Features

* **go:** add the Go SDK binding — Shipment 1 ([#135](https://github.com/nimbus-agent/nimbus-sdk/issues/135)) ([3848ad1](https://github.com/nimbus-agent/nimbus-sdk/commit/3848ad164024e117934249695c73d55cf30b68e5))
* **go:** gate the public API surface with a committed snapshot ([#140](https://github.com/nimbus-agent/nimbus-sdk/issues/140)) ([1ec933d](https://github.com/nimbus-agent/nimbus-sdk/commit/1ec933d030d76640eb9dfd78c9df8bee99d8d78b))

## Changelog
