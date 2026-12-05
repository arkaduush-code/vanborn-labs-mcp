# Changelog

All notable changes to this project are documented in this file.

## 0.2.1 - 2026-12-05

### Added

- Unit and CLI tests that run without an Apify token
- GitHub Actions CI on Node 20, 22 and 24
- `SECURITY.md` for private vulnerability reports
- This changelog

### Changed

- README now lists every enabled tool, plus install, configuration and bring-your-own Apify token instructions
- HTTP `/health` response includes the package version
- The MCP server sets `maxToolInputElements` so oversized tool arguments are rejected
- Updated Express and development dependencies to current compatible versions
- `@modelcontextprotocol/sdk` stays on 1.32.2, the latest v1 release. The v2 line is a breaking package split, so it is not part of this maintenance update

### Security

- Updated the transitive `cross-spawn` dependency to a patched 7.1.x release
- Zod stays on v3 for compatibility with the current schema helpers. A high-severity advisory is fixed only in Zod 4, which is a breaking upgrade and was not adopted here. Input size is instead bounded through `maxToolInputElements`.

## 0.2.0 - 2026-11-17

### Added

- MCPB bundle and official MCP Registry `server.json`
- Enabled Merchant Feed Doctor, GTA 6 news and viral-clip trackers, Content Rewards campaigns monitor, and Clip Views and Earnings Tracker

## 0.1.0

Initial public Van Born Labs MCP server, with YouTube, Google News, email and domain validation, and ATS career job tools.
