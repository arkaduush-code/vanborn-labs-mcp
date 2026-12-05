# Security Policy

## Reporting a vulnerability

Please email [vanbornlabs@gmail.com](mailto:vanbornlabs@gmail.com) with a description of the issue and steps to reproduce it. Do not open a public GitHub issue for a security report.

We aim to acknowledge reports within a few business days.

## Tokens and secrets

This server does not ship with an Apify token. You must provide your own `APIFY_TOKEN`.

- Never commit tokens, `.env` files, private keys, or credentials.
- The server sends the token only as an `Authorization` header to the official Apify API (`https://api.apify.com`).
- Error messages redact bearer tokens and `apify_api_` values.
- Tool runs are billed to the Apify account that owns the token (pay-per-event).

## Supported versions

The latest GitHub release is the supported version. Please upgrade before reporting an issue that may already be fixed.
