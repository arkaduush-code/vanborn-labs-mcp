import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { enabledActors, loadCatalog, loadInputSchema, packageRoot } from "../src/config.js";
import { ApifyRequestError, getApifyToken, runSyncGetDatasetItems } from "../src/apify.js";
import { applyLimitDefaults, createServer, SERVER_NAME, SERVER_VERSION } from "../src/server.js";
import { actorInputZod, jsonSchemaToZod, toJsonSchema, withLimitDefault } from "../src/schema.js";

test("package root contains actors.json and schemas", () => {
  const root = packageRoot();
  assert.equal(fs.existsSync(path.join(root, "actors.json")), true);
  assert.equal(fs.existsSync(path.join(root, "schemas")), true);
});

test("catalog loads and every actor has a schema file", () => {
  const catalog = loadCatalog();
  assert.equal(catalog.namespace, "vanborn_labs");
  assert.equal(catalog.storeUrl, "https://apify.com/vanborn_labs");
  assert.equal(catalog.websiteUrl, "https://vanbornlabs.com");
  assert.ok(catalog.actors.length >= 10);

  const names = new Set<string>();
  for (const actor of catalog.actors) {
    assert.ok(actor.toolName, "missing toolName");
    assert.ok(actor.actorId.includes("~"), `unexpected actorId ${actor.actorId}`);
    assert.ok(actor.storeUrl.startsWith("https://apify.com/vanborn_labs/"));
    assert.ok(actor.title);
    assert.ok(actor.description.length > 40);
    assert.equal(typeof actor.enabled, "boolean");
    assert.ok(actor.schemaFile.startsWith("schemas/"));
    assert.equal(fs.existsSync(path.join(packageRoot(), actor.schemaFile)), true);
    assert.equal(typeof actor.timeoutSecs, "number");
    assert.ok(!names.has(actor.toolName), `duplicate tool ${actor.toolName}`);
    names.add(actor.toolName);
    loadInputSchema(actor);
  }

  const enabled = enabledActors(catalog);
  assert.ok(enabled.length >= 10);
  assert.ok(enabled.every((actor) => actor.enabled));
  assert.ok(enabled.some((actor) => actor.toolName === "email_domain_validator"));
});

test("applyLimitDefaults fills the limit field only when it is missing", () => {
  const actor = {
    toolName: "demo",
    actorId: "vanborn_labs~demo",
    actorNumericId: "x",
    actorName: "demo",
    storeUrl: "https://apify.com/vanborn_labs/demo",
    title: "Demo",
    description: "Demo tool",
    enabled: true,
    schemaFile: "schemas/google-news-rss-scraper.json",
    limitField: "maxItems",
    defaultMaxItems: 5,
    timeoutSecs: 60,
  };

  assert.deepEqual(applyLimitDefaults({}, actor).maxItems, 5);
  assert.deepEqual(applyLimitDefaults({ maxItems: null }, actor).maxItems, 5);
  assert.deepEqual(applyLimitDefaults({ maxItems: 3, q: "news" }, actor), { maxItems: 3, q: "news" });

  const noLimit = { ...actor, limitField: undefined };
  assert.deepEqual(applyLimitDefaults({ q: "news" }, noLimit), { q: "news" });
});

test("toJsonSchema strips Apify-only fields and keeps nullable types", () => {
  const cleaned = toJsonSchema({
    type: "object",
    schemaVersion: 1,
    editor: "json",
    prefill: { foo: 1 },
    properties: {
      name: { type: "string", editor: "textfield", description: "Name" },
      count: { type: "integer", nullable: true, minimum: 0 },
    },
  });

  assert.equal("schemaVersion" in cleaned, false);
  assert.equal("editor" in cleaned, false);
  assert.equal("prefill" in cleaned, false);
  const props = cleaned.properties as Record<string, Record<string, unknown>>;
  assert.equal("editor" in props.name, false);
  assert.deepEqual(props.count.type, ["integer", "null"]);
});

test("withLimitDefault documents the MCP default on the limit field", () => {
  const schema = {
    type: "object",
    properties: {
      maxItems: { type: "integer", description: "Maximum items to return." },
    },
  };
  const next = withLimitDefault(schema, "maxItems", 5);
  const field = (next.properties as Record<string, Record<string, unknown>>).maxItems;
  assert.equal(field.default, 5);
  assert.match(String(field.description), /Defaults to 5/);
});

test("jsonSchemaToZod validates strings, integers, enums and objects", () => {
  const schema = jsonSchemaToZod({
    type: "object",
    required: ["query"],
    properties: {
      query: { type: "string", minLength: 1, description: "Search query" },
      language: { type: "string", enum: ["en", "pl"], default: "en" },
      maxItems: { type: "integer", minimum: 1, maximum: 100 },
      flags: { type: "array", items: { type: "string" } },
    },
  });

  const parsed = schema.parse({ query: "mcp", maxItems: 3, flags: ["a"] });
  assert.equal(parsed.query, "mcp");
  assert.equal(parsed.language, "en");
  assert.deepEqual(parsed.flags, ["a"]);
  assert.throws(() => schema.parse({ query: "" }));
  assert.throws(() => schema.parse({ query: "mcp", maxItems: 0 }));
  assert.throws(() => schema.parse({}));
});

test("actorInputZod accepts a real actor schema and applies the default limit", () => {
  const catalog = loadCatalog();
  const news = catalog.actors.find((actor) => actor.toolName === "google_news_rss");
  assert.ok(news);
  const zodSchema = actorInputZod(loadInputSchema(news), news.limitField, news.defaultMaxItems);
  const parsed = zodSchema.parse({ queries: ["model context protocol"] });
  assert.equal(parsed[news.limitField ?? "maxItems"], news.defaultMaxItems);
});

test("getApifyToken reads and trims APIFY_TOKEN without logging it", () => {
  const previous = process.env.APIFY_TOKEN;
  try {
    delete process.env.APIFY_TOKEN;
    assert.equal(getApifyToken(), undefined);
    process.env.APIFY_TOKEN = "  demo-token  ";
    assert.equal(getApifyToken(), "demo-token");
  } finally {
    if (previous === undefined) delete process.env.APIFY_TOKEN;
    else process.env.APIFY_TOKEN = previous;
  }
});

test("ApifyRequestError keeps status and a redacted preview", () => {
  const err = new ApifyRequestError("Apify 401: bad token", 401, "denied");
  assert.equal(err.status, 401);
  assert.equal(err.bodyPreview, "denied");
  assert.equal(err.name, "ApifyRequestError");
});

test("runSyncGetDatasetItems rejects a missing actor without putting the token in the error", async () => {
  const previous = process.env.APIFY_TOKEN;
  const fake = "apify_api_THISISNOTAREALTOKEN_FOR_TESTS";
  try {
    await assert.rejects(
      () =>
        runSyncGetDatasetItems({
          actorId: "vanborn_labs~this-actor-does-not-exist-xyz",
          token: fake,
          input: {},
          timeoutSecs: 5,
        }),
      (err: unknown) => {
        assert.ok(err instanceof ApifyRequestError);
        assert.equal(String(err).includes(fake), false);
        assert.equal(String(err).includes("apify_api_"), false);
        return true;
      },
    );
  } finally {
    if (previous === undefined) delete process.env.APIFY_TOKEN;
    else process.env.APIFY_TOKEN = previous;
  }
});

test("in-memory MCP server lists enabled tools and serves the free catalog", async () => {
  const catalog = loadCatalog();
  const expected = new Set([...enabledActors(catalog).map((actor) => actor.toolName), "vanborn_labs_catalog"]);
  const server = createServer(catalog);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "unit-test", version: "0.0.0" });
  await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);

  try {
    assert.equal(SERVER_NAME, "vanborn-labs");
    assert.equal(SERVER_VERSION, "0.2.1");

    const listed = await client.listTools();
    const names = listed.tools.map((tool) => tool.name).sort();
    assert.deepEqual(names, [...expected].sort());

    const catalogTool = listed.tools.find((tool) => tool.name === "vanborn_labs_catalog");
    assert.ok(catalogTool);
    assert.equal(catalogTool.annotations?.readOnlyHint, true);

    const result = await client.callTool({ name: "vanborn_labs_catalog", arguments: {} });
    assert.equal(result.isError ?? false, false);
    const text = (result.content as Array<{ type: string; text?: string }>)
      .filter((part) => part.type === "text")
      .map((part) => part.text ?? "")
      .join("\n");
    const payload = JSON.parse(text);
    assert.equal(payload.brand, "Van Born Labs");
    assert.ok(payload.tools.some((tool: { tool: string }) => tool.tool === "email_domain_validator"));

    const previous = process.env.APIFY_TOKEN;
    delete process.env.APIFY_TOKEN;
    try {
      const missing = await client.callTool({
        name: "email_domain_validator",
        arguments: { emails: ["not-an-email"] },
      });
      assert.equal(missing.isError, true);
      const message = (missing.content as Array<{ type: string; text?: string }>)
        .map((part) => part.text ?? "")
        .join("\n");
      assert.match(message, /APIFY_TOKEN is not set/);
    } finally {
      if (previous === undefined) delete process.env.APIFY_TOKEN;
      else process.env.APIFY_TOKEN = previous;
    }
  } finally {
    await client.close();
    await server.close();
  }
});

test("loadCatalog can use VANBORN_LABS_MCP_CONFIG", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vbl-mcp-"));
  const configPath = path.join(dir, "actors.json");
  fs.writeFileSync(
    configPath,
    JSON.stringify({
      namespace: "test",
      storeUrl: "https://apify.com/vanborn_labs",
      websiteUrl: "https://vanbornlabs.com",
      actors: [],
    }),
  );
  const previous = process.env.VANBORN_LABS_MCP_CONFIG;
  try {
    process.env.VANBORN_LABS_MCP_CONFIG = configPath;
    const catalog = loadCatalog();
    assert.equal(catalog.namespace, "test");
    assert.deepEqual(catalog.actors, []);
  } finally {
    if (previous === undefined) delete process.env.VANBORN_LABS_MCP_CONFIG;
    else process.env.VANBORN_LABS_MCP_CONFIG = previous;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
