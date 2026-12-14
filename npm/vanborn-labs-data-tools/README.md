# vanborn-labs-data-tools

Local STDIO [MCP](https://modelcontextprotocol.io) server for **[Van Born Labs](https://vanbornlabs.com)** data tools. It lets desktop MCP clients such as Claude Desktop and Cursor use the Van Born Labs tools, and it can pay for each call automatically in USDC via [x402](https://www.x402.org). No subscriptions and no API keys.

- Website: https://vanbornlabs.com
- Remote MCP server: `https://vanbornlabs.com/mcp`
- Source: https://github.com/arkaduush-code/vanborn-labs-mcp
- Official MCP Registry: `com.vanbornlabs/data-tools`

## What you get

One connection gives your AI assistant the full live Van Born Labs tool catalog (76 tools at the time of this release), including:

- Email and domain validation, DNS, WHOIS, SSL certificate and security header checks
- Google News search, Google Trends, ATS job listings and company hiring signals
- Website SEO, tech stack, broken links, sitemap, page-to-markdown and compliance audits
- Shopify and WooCommerce product feeds and merchant feed checks
- Service health, recent incidents, error triage and login-provider (auth) health checks
- Company verification, sanctions screening and SEC filing changes
- Token, wallet and crypto safety checks, whale activity and x402 payment preflight

The tool list, descriptions, input schemas and prices come from the live server at startup, so new tools appear without updating this package. Call the free `list_prices` tool to see current prices. Most tools cost a few US cents per call.

## Two ways to connect

### Option 1: remote server (no install)

If your MCP client supports remote Streamable HTTP servers, connect directly to:

```text
https://vanbornlabs.com/mcp
```

`tools/list` is free. Paid tool calls return standard x402 payment requirements, which an x402-aware client can pay.

### Option 2: local STDIO server (this package)

Use this package when your client needs a local STDIO server, or when you want this server to pay for calls from your own wallet. Requires Node.js 20 or later.

```bash
npx -y vanborn-labs-data-tools
```

Without a wallet key, `tools/list` and free tools such as `list_prices` work normally. A paid call returns the x402 payment requirements plus instructions on how to configure a wallet.

## Client configuration

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "vanborn-labs": {
      "command": "npx",
      "args": ["-y", "vanborn-labs-data-tools"],
      "env": {
        "X402_EVM_PRIVATE_KEY": "0x...",
        "MAX_PRICE_USD": "0.10"
      }
    }
  }
}
```

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "vanborn-labs": {
      "command": "npx",
      "args": ["-y", "vanborn-labs-data-tools"]
    }
  }
}
```

Leave out the `env` block if you do not want automatic payments.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `X402_EVM_PRIVATE_KEY` | EVM wallet private key (hex) for automatic USDC payments on Base, Polygon or Arbitrum. Optional. |
| `X402_SOLANA_SECRET_KEY` | Solana wallet secret key (base58 or JSON byte array) for automatic USDC payments on Solana. Optional. |
| `MAX_PRICE_USD` | Maximum price per call that may be paid automatically. Default `0.10`. |
| `VBL_MCP_URL` | Remote server URL. Default `https://vanbornlabs.com/mcp`. |

Use a dedicated wallet funded only with what you intend to spend. Never share your private keys.

## Disclaimer

Results of crypto-related tools include: Informational data only. Not financial advice.

## License

MIT
