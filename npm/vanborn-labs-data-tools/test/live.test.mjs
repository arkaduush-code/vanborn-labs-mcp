import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [new URL("../src/index.mjs", import.meta.url).pathname],
  env: { ...process.env, X402_SOLANA_SECRET_KEY: "", X402_EVM_PRIVATE_KEY: "" },
  stderr: "inherit",
});
const client = new Client({ name: "vbl-test", version: "0.0.1" });
await client.connect(transport);
const { tools } = await client.listTools();
console.log("tools:", tools.length, "auth_health:", tools.some((t) => t.name === "auth_health"));
const free = await client.callTool({ name: "list_prices", arguments: {} });
console.log("list_prices isError:", !!free.isError, "len:", free.content?.[0]?.text?.length);
const paid = await client.callTool({ name: "dns_lookup", arguments: { domain: "vanbornlabs.com" } });
console.log("dns_lookup isError:", !!paid.isError);
console.log(paid.content.map((c) => c.text).join("\n").slice(-500));
await client.close();
