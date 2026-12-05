# Van Born Labs MCP Server

Model Context Protocol (MCP) server for **[Van Born Labs](https://apify.com/vanborn_labs)** data tools. AI assistants such as **Claude**, **Cursor**, **ChatGPT** (connectors) and **Grok** can discover and call Merchant Feed Doctor, YouTube scrapers, a Google News RSS scraper, an email and domain validator, ATS job scrapers, and more.

Store: [apify.com/vanborn_labs](https://apify.com/vanborn_labs)  
Website: [vanbornlabs.com](https://vanbornlabs.com)  
Source: [github.com/arkaduush-code/vanborn-labs-mcp](https://github.com/arkaduush-code/vanborn-labs-mcp)

Product pages:

- [MCP overview](https://vanbornlabs.com/products/mcp/)
- [Merchant Feed Doctor](https://vanbornlabs.com/products/merchant-feed-doctor/)
- [YouTube Video Details & Outlier Score](https://vanbornlabs.com/products/youtube-video-details-outlier-score/)
- [YouTube Comments Scraper](https://vanbornlabs.com/products/youtube-comments-scraper-fast/)
- [ATS Career Jobs Scraper](https://vanbornlabs.com/products/ats-career-jobs-scraper/)
- [Google News RSS Scraper](https://vanbornlabs.com/products/google-news-rss-scraper/)
- [Email Verifier & Domain Validator](https://vanbornlabs.com/products/email-domain-validator/)
- [YouTube Outlier Score](https://vanbornlabs.com/products/youtube-outlier-score/) (Chrome extension, live)
- [Job Post Age Checker](https://vanbornlabs.com/products/job-post-age-checker/) (Chrome extension, live)

Contact: [vanbornlabs@gmail.com](mailto:vanbornlabs@gmail.com)

You bring **your own [Apify](https://apify.com) API token**. Each tool starts a Van Born Labs **pay-per-event** actor on your account, so you are billed for the run and we earn the developer share. The server never uses a shared token and never ships with one. Set `APIFY_TOKEN` in the MCP client config as shown below.

## Also on RapidAPI

Several of these tools are also listed as HTTP APIs on RapidAPI, with a free plan on those listings:

- Merchant Feed Doctor: https://rapidapi.com/ArielaSmith/api/merchant-feed-doctor-api
- Google Shopping Feed Monitor: https://rapidapi.com/ArielaSmith/api/google-shopping-feed-monitor-api-merchant-center-alerts
- Shopify Competitor Store Watcher: https://rapidapi.com/ArielaSmith/api/shopify-competitor-store-watcher-api
- ATS Career Jobs Scraper: https://rapidapi.com/ArielaSmith/api/ats-career-jobs
- Company Hiring Signals: https://rapidapi.com/ArielaSmith/api/company-hiring-signals1
- Email Verifier and Domain Validator: https://rapidapi.com/ArielaSmith/api/email-domain-validator3
- Website Contacts Scraper: https://rapidapi.com/ArielaSmith/api/website-contacts-scraper-emails-phones-socials
- Google News Scraper: https://rapidapi.com/ArielaSmith/api/google-news-rss
- Website SEO Audit: https://rapidapi.com/ArielaSmith/api/website-seo-audit-api4
- Google Trends Trending Now: https://rapidapi.com/ArielaSmith/api/google-trends-trending-now-api1
- Apple App Store Scraper: https://rapidapi.com/ArielaSmith/api/app-store-scraper-api1
- Google Ads Transparency: https://rapidapi.com/ArielaSmith/api/google-ads-transparency-api6
- Campaign Top Clips and Winning Formats: https://rapidapi.com/ArielaSmith/api/campaign-top-clips-winning-formats
- Clip Views and Earnings Tracker: https://rapidapi.com/ArielaSmith/api/clip-views-earnings-tracker
- Content Rewards Campaigns Monitor: https://rapidapi.com/ArielaSmith/api/clipping-campaigns-monitor-content-rewards
- GTA 6 News and Leaks Monitor: https://rapidapi.com/ArielaSmith/api/gta-6-news-leaks-monitor
- GTA 6 Viral Clips Tracker: https://rapidapi.com/ArielaSmith/api/gta-6-viral-clips-trends-tracker
- YouTube Viral Moments Finder: https://rapidapi.com/ArielaSmith/api/viral-moments-finder
- YouTube Comments Scraper: https://rapidapi.com/ArielaSmith/api/youtube-comments-api3

## Tools

Enabled today (public on the Apify Store):

| Tool | What it does | Price (pay-per-event) |
| --- | --- | --- |
| `merchant_feed_doctor` | Validate and auto-fix Google Merchant Center and Google Shopping product feeds | $0.01 per product checked + $0.25 start fee |
| `youtube_video_details` | YouTube video details, views, likes, tags, chapters and outlier score | $0.80 / 1,000 videos |
| `youtube_comments` | YouTube comments and replies from videos, Shorts, channels or search | $1.00 / 1,000 comments |
| `ats_career_jobs` | Jobs from Greenhouse, Lever, Ashby, Workable and other public ATS boards | $2.00 / 1,000 jobs |
| `google_news_rss` | Google News headlines by keyword, topic, site or country | $1.00 / 1,000 articles |
| `email_domain_validator` | Email and domain validation: syntax, typos, MX, SPF, DMARC, disposable | $0.50 / 1,000 results |
| `gta6_news_leaks` | GTA 6 news and leaks monitor | $3.00 / 1,000 articles |
| `gta6_viral_clips` | GTA 6 viral clips and trends tracker | $5.00 / 1,000 videos |
| `content_rewards_campaigns` | Content Rewards campaigns monitor | $1.20 / 1,000 campaigns |
| `clip_views_earnings` | Clip views and earnings tracker | $1.50 / 1,000 successful posts |
| `vanborn_labs_catalog` | Lists every configured tool (including ones not yet enabled). Free, no run. | Free |

Other public Store actors are listed in `actors.json` with `"enabled": false` until they are turned on here: Company Hiring Signals, Competitor Ads Radar, Google Ads Transparency, Website SEO Audit, YouTube Shorts outliers, Google Trends, the Apple App Store scraper, Campaign Top Clips, YouTube Viral Moments and Transcripts.

Each tool uses the actor's official input schema. If you omit the limit field (`maxItems`, `maxResults`, `maxJobs`, ...), the server applies a **small default** so a casual prompt does not start a large, expensive run.

## Install

Requirements: Node.js 18.18 or later, and an Apify API token from [console.apify.com/settings/integrations](https://console.apify.com/settings/integrations).

### npx (recommended)

```bash
npx -y vanborn-labs-mcp
```

The npm package is not published yet. Until it is, install from source or use the MCPB bundle attached to the [GitHub release](https://github.com/arkaduush-code/vanborn-labs-mcp/releases).

### Claude Desktop

Add this to `claude_desktop_config.json`:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "vanborn-labs": {
      "command": "npx",
      "args": ["-y", "vanborn-labs-mcp"],
      "env": {
        "APIFY_TOKEN": "your_apify_token"
      }
    }
  }
}
```

Restart Claude Desktop after saving. Replace `your_apify_token` with your personal Apify token. Do not commit that file if it contains a real token.

### Cursor

Add this to `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (project):

```json
{
  "mcpServers": {
    "vanborn-labs": {
      "command": "npx",
      "args": ["-y", "vanborn-labs-mcp"],
      "env": {
        "APIFY_TOKEN": "your_apify_token"
      }
    }
  }
}
```

### Streamable HTTP (ChatGPT connectors, remote hosts, Docker)

```bash
npx -y vanborn-labs-mcp --http --host 127.0.0.1 --port 8080
```

The MCP endpoint is `http://127.0.0.1:8080/mcp` (POST). Health check: `GET /health`.

For a container:

```bash
docker build -t vanborn-labs-mcp .
docker run --rm -e APIFY_TOKEN=your_apify_token -p 8080:8080 vanborn-labs-mcp
```

### From source

```bash
git clone https://github.com/arkaduush-code/vanborn-labs-mcp.git
cd vanborn-labs-mcp
npm install
npm run build
export APIFY_TOKEN=your_apify_token
node dist/index.js
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `APIFY_TOKEN` | **Required to call tools.** Your personal Apify API token. Bring your own; never committed; billed to your Apify account. |
| `VANBORN_LABS_MCP_CONFIG` | Optional path to a custom `actors.json`. |
| `VANBORN_LABS_MCP_ROOT` | Optional package root if `actors.json` and `schemas/` live elsewhere. |

The tool list is driven by [`actors.json`](./actors.json). To add an actor after it is published:

1. Fetch its input schema (or run `npm run sync-schemas` with `APIFY_TOKEN`).
2. Add one entry to `actors.json` with `toolName`, `actorId` (`username~name`), `schemaFile`, `limitField`, `defaultMaxItems`, `timeoutSecs` and a keyword-rich `description`.
3. Set `"enabled": true`.
4. Rebuild.

Input schemas in `schemas/` were taken from each actor's input schema via the Apify API.

## Development

```bash
npm install
npm run lint
npm run build
npm test          # unit and CLI tests; no Apify token required
npm run test:live # list tools plus two cheap live runs (needs APIFY_TOKEN; keep under $0.05)
npx -y @modelcontextprotocol/inspector node dist/index.js
```

## Publishing

The source repository is public on GitHub. The npm package is not published yet. MCPB bundles are attached to GitHub releases.

## Security

See [SECURITY.md](./SECURITY.md) for how to report a vulnerability. Do not open a public issue for a security report.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## License

MIT © Van Born Labs
