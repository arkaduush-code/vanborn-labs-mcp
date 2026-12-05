import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tsxBin = path.join(root, "node_modules/tsx/dist/cli.mjs");
const entry = path.join(root, "src/index.ts");

function spawnServer(args: string[]): ChildProcess {
  return spawn(process.execPath, [tsxBin, entry, ...args], {
    cwd: root,
    env: { ...process.env, APIFY_TOKEN: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function run(args: string[], opts: { timeoutMs?: number } = {}): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawnServer(args);
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (buf) => {
      stdout += buf.toString("utf8");
    });
    child.stderr?.on("data", (buf) => {
      stderr += buf.toString("utf8");
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`timed out: ${args.join(" ")}\n${stderr}`));
    }, opts.timeoutMs ?? 15_000);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

function get(url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let body = "";
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => {
        resolve({ status: res.statusCode ?? 0, body });
      });
    });
    req.on("error", reject);
    req.setTimeout(2000, () => {
      req.destroy(new Error("request timeout"));
    });
  });
}

async function waitForHealth(port: number, timeoutMs = 15_000): Promise<{ status: number; body: string }> {
  const start = Date.now();
  let lastError: unknown;
  while (Date.now() - start < timeoutMs) {
    try {
      const result = await get(`http://127.0.0.1:${port}/health`);
      if (result.status === 200) return result;
      lastError = new Error(`status ${result.status}: ${result.body}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`server did not become healthy: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
}

test("--help prints usage and exits 0", async () => {
  const result = await run(["--help"]);
  assert.equal(result.code, 0);
  assert.match(result.stderr, /Van Born Labs MCP server/);
  assert.match(result.stderr, /APIFY_TOKEN/);
  assert.match(result.stderr, /--http/);
});

test("invalid --port exits with an error", async () => {
  const result = await run(["--http", "--port", "nope"]);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /Invalid --port/);
});

test("HTTP /health returns ok and the package version", async () => {
  const port = 18000 + Math.floor(Math.random() * 1000);
  const child = spawnServer(["--http", "--host", "127.0.0.1", "--port", String(port)]);
  let stderr = "";
  child.stderr?.on("data", (buf) => {
    stderr += buf.toString("utf8");
  });
  child.on("exit", (code) => {
    if (code !== null && code !== 0 && !stderr.includes("killed")) {
      // captured for the assertion below if waitForHealth fails
    }
  });

  try {
    const health = await waitForHealth(port);
    const payload = JSON.parse(health.body);
    assert.equal(payload.ok, true);
    assert.equal(payload.name, "vanborn-labs-mcp");
    assert.equal(payload.version, "0.2.1");
  } catch (err) {
    throw new Error(`${err instanceof Error ? err.message : String(err)}\nstderr:\n${stderr}`);
  } finally {
    child.kill("SIGTERM");
    await new Promise((resolve) => child.once("close", resolve));
  }
});
