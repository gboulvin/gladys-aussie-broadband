# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- First version of the Aussie Broadband integration, created from the Gladys JavaScript template.
- One device per broadband service of the My Aussie account, with data used, downloaded, uploaded, remaining, quota used (%) and days until the reset.
- Scene triggers `usage_threshold_reached` (80, 90, 100 %) and `usage_period_reset`, scene action `refresh_usage`, and the `data_usage` dashboard widget.
- "Test the connection" button; manifest texts and documentation in English, French, German and Spanish; Australia-only (`countries`), cloud transport.

### Changed

- SDK `@gladysassistant/integration-sdk` checked: already at the latest version (0.16.1).

### Fixed

- Manifest: the `username` config field now uses the `string` type, as the store requires.

### Removed

- The template's demo devices (weather station, plug, light, switch, motion sensor, camera), Open-Meteo driver, demo scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-aussie-broadband/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-aussie-broadband/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-aussie-broadband/releases/tag/v1.1.0
