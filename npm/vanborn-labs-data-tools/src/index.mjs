#!/usr/bin/env node
// vanborn-labs-data-tools: local STDIO MCP server that forwards to the remote
// Van Born Labs MCP server (https://vanbornlabs.com/mcp) and can pay x402 USDC
// per tool call from a wallet key given in the environment.
import { readFileSync } from "node:fs";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { wrapMCPClientWithPayment } from "@x402/mcp";
import { x402Client } from "@x402/core/client";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { registerExactSvmScheme } from "@x402/svm/exact/client";
import {
  createKeyPairSignerFromBytes,
  createKeyPairSignerFromPrivateKeyBytes,
} from "@solana/kit";
import bs58 from "bs58";
import { privateKeyToAccount } from "viem/accounts";

const PKG = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const REMOTE_URL = process.env.VBL_MCP_URL || "https://vanbornlabs.com/mcp";
const DISCLAIMER = "Informational data only. Not financial advice.";

// Tools whose results are about crypto assets, wallets or on-chain activity.
const CRYPTO_TOOLS = new Set([
  "token_safety_check",
  "wallet_safety_check",
  "token_approvals_check",
  "stablecoin_check",
  "x402_payment_preflight",
  "crypto_safety_bundle",
  "whale_activity_feed",
  "whale_wallet_profile",
  "hyperliquid_whale_positions",
  "hyperliquid_liquidation_map",
  "crypto_funding_filings",
  "sandwich_risk_check",
  "sandwich_check",
  "token_deep_scan",
  "token_deep_scan_batch",
  "holder_clusters",
  "early_buyers",
  "creator_history",
  "token_preflight",
  "wallet_risk",
  "token_full_check",
  "x402_trust",
  "token_changes",
  "wallet_delta",
]);

function getMaxPriceUsd() {
  const raw = process.env.MAX_PRICE_USD;
  if (raw === undefined || raw.trim() === "") return 0.1;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0.1;
}

function parseSolanaSecretKey(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    const arr = JSON.parse(trimmed);
    if (!Array.isArray(arr)) {
      throw new Error("X402_SOLANA_SECRET_KEY JSON must be an array of bytes");
    }
    return Uint8Array.from(arr);
  }
  return bs58.decode(trimmed);
}

function buildPaymentClient(maxPriceUsd) {
  const solanaKey = process.env.X402_SOLANA_SECRET_KEY?.trim();
  const evmKey = process.env.X402_EVM_PRIVATE_KEY?.trim();
  if (!solanaKey && !evmKey) return null;

  const client = x402Client.fromConfig({
    schemes: [],
    spendControls: { maxAmountPerPayment: `$${maxPriceUsd}` },
  });

  if (solanaKey) {
    const bytes = parseSolanaSecretKey(solanaKey);
    client.__solanaBytes = bytes;
  }
  if (evmKey) {
    const hexKey = evmKey.startsWith("0x") ? evmKey : `0x${evmKey}`;
    registerExactEvmScheme(client, { signer: privateKeyToAccount(hexKey) });
  }
  return client;
}

async function registerSolana(client) {
  const bytes = client.__solanaBytes;
  if (!bytes) return;
  const signer =
    bytes.length === 32
      ? await createKeyPairSignerFromPrivateKeyBytes(bytes)
      : await createKeyPairSignerFromBytes(bytes);
  registerExactSvmScheme(client, { signer });
  delete client.__solanaBytes;
}

function addDisclaimer(name, result) {
  if (!CRYPTO_TOOLS.has(name) || !result || !Array.isArray(result.content)) return result;
  const already = result.content.some(
    (c) => c && c.type === "text" && typeof c.text === "string" && c.text.includes(DISCLAIMER),
  );
  if (already) return result;
  return { ...result, content: [...result.content, { type: "text", text: DISCLAIMER }] };
}

function paymentHint(maxPriceUsd) {
  return [
    "",
    "This tool is paid per call in USDC via x402 (Base, Solana, Polygon or Arbitrum).",
    "To let this server pay automatically, set one wallet key in its environment:",
    "- X402_EVM_PRIVATE_KEY (hex) for Base, Polygon or Arbitrum USDC",
    "- X402_SOLANA_SECRET_KEY (base58 or JSON byte array) for Solana USDC",
    `MAX_PRICE_USD caps the spend per call (current: $${maxPriceUsd}).`,
    "Use a dedicated wallet funded only with what you intend to spend.",
  ].join("\n");
}

function isPaymentRequiredResult(result) {
  if (!result || !result.isError) return false;
  const sc = result.structuredContent;
  if (sc && Array.isArray(sc.accepts)) return true;
  const first = result.content?.[0];
  if (first?.type === "text") {
    try {
      const parsed = JSON.parse(first.text);
      return Array.isArray(parsed?.accepts);
    } catch {
      return false;
    }
  }
  return false;
}

async function connectRemote() {
  const client = new Client({ name: PKG.name, version: PKG.version });
  const transport = new StreamableHTTPClientTransport(new URL(REMOTE_URL), {
    requestInit: { headers: { "User-Agent": `${PKG.name}/${PKG.version}` } },
  });
  await client.connect(transport);
  return client;
}

async function main() {
  const maxPriceUsd = getMaxPriceUsd();
  const paymentClient = buildPaymentClient(maxPriceUsd);
  if (paymentClient) await registerSolana(paymentClient);

  let remote = await connectRemote();
  let paid = paymentClient
    ? wrapMCPClientWithPayment(remote, paymentClient, { autoPayment: true })
    : null;

  async function reconnect() {
    try {
      await remote.close();
    } catch {
      // ignore
    }
    remote = await connectRemote();
    paid = paymentClient
      ? wrapMCPClientWithPayment(remote, paymentClient, { autoPayment: true })
      : null;
  }

  async function withReconnect(fn) {
    try {
      return await fn();
    } catch (err) {
      // Session may have expired on the remote side; reconnect once and retry.
      const msg = err instanceof Error ? err.message : String(err);
      if (/payment|402|exceeds|spend/i.test(msg)) throw err;
      await reconnect();
      return await fn();
    }
  }

  const server = new Server(
    { name: "vanbornlabs-data-tools", version: PKG.version },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async (request) => {
    const params = request.params?.cursor ? { cursor: request.params.cursor } : undefined;
    return await withReconnect(() => remote.listTools(params));
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;
    try {
      let result;
      if (paid) {
        result = await withReconnect(() => paid.callTool(name, args));
        if (result && typeof result === "object") {
          const { paymentMade, paymentResponse, ...rest } = result;
          result = rest;
          if (paymentMade && paymentResponse) {
            result._meta = {
              ...(result._meta || {}),
              "x402/payment-response": paymentResponse,
            };
          }
        }
      } else {
        result = await withReconnect(() => remote.callTool({ name, arguments: args }));
        if (isPaymentRequiredResult(result)) {
          const content = Array.isArray(result.content) ? [...result.content] : [];
          content.push({ type: "text", text: paymentHint(maxPriceUsd) });
          result = { ...result, content };
        }
      }
      return addDisclaimer(name, result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        isError: true,
        content: [{ type: "text", text: `Tool "${name}" failed: ${msg}` }],
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(
    "vanborn-labs-data-tools failed to start:",
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
