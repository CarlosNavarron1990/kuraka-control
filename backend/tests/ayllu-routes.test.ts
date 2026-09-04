/**
 * `ayllu` routes — HTTP wiring (AC 17-20). `supertest` is authorized but
 * cannot be installed (root-owned `node_modules`, PF-1 blocked) — this
 * file exercises the real HTTP layer via Node 22's global `fetch` against
 * `createAylluRouter({ vaultRoot })` mounted on a throwaway `express()`
 * instance on an ephemeral port (AC 23), with ZERO new dependencies.
 */
import type { AddressInfo } from "node:net";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import express from "express";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { AylluMap, ERROR_CODE } from "@kuraka-control/contracts";
import { createAylluRouter } from "../src/routes/ayllu.js";
import { MAX_READ_BYTES } from "../src/repositories/boundedRead.js";

const STATIC_FIXTURE_ROOT = path.join(import.meta.dirname, "fixtures", "vault");

function mkVault(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ayllu-routes-"));
  return fs.realpathSync(dir);
}

function writeMd(vaultRoot: string, kindDir: string, id: string, content: string): void {
  fs.mkdirSync(path.join(vaultRoot, kindDir), { recursive: true });
  fs.writeFileSync(path.join(vaultRoot, kindDir, `${id}.md`), content);
}

/**
 * Raw HTTP GET bypassing `fetch`'s WHATWG URL normalization, which
 * collapses an exact literal ".." path segment (and its percent-encoded
 * form) client-side before the request is ever sent — a real HTTP client
 * (not bound to that normalization) can still deliver such a segment
 * verbatim, so the route-level defense (AC 19) must be tested against it.
 */
function rawGet(baseUrl: string, urlPath: string): Promise<{ status: number; body: { error?: { code: string } } }> {
  return new Promise((resolve, reject) => {
    const { hostname, port } = new URL(baseUrl);
    const req = http.get({ host: hostname, port: Number(port), path: urlPath }, (res) => {
      let data = "";
      res.on("data", (chunk: Buffer) => (data += chunk.toString("utf-8")));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode ?? 0, body: data ? JSON.parse(data) : {} });
        } catch (err) {
          reject(err as Error);
        }
      });
    });
    req.on("error", reject);
  });
}

async function startApp(vaultRoot: string): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  const app = express();
  app.use(express.json());
  app.use("/api", createAylluRouter({ vaultRoot }));
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe("GET /api/ayllu/map — populated vault (S2.37)", () => {
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const started = await startApp(STATIC_FIXTURE_ROOT);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(() => close());

  it("S2.37 — 200, body validates against AylluMap, every field present on at least one agent", async () => {
    const res = await fetch(`${baseUrl}/api/ayllu/map`);

    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = AylluMap.parse(body);
    const withMarkers = parsed.agents.find((a) => a.id === "agent-with-markers");
    expect(withMarkers).toMatchObject({
      id: "agent-with-markers",
      model: "sonnet",
      maxTurns: 42,
      tools: "Read, Write",
      disallowed: "NotebookEdit",
      skills: ["fixture-skill"],
      memory: "persistent",
      desc: expect.any(String),
      phase: expect.any(String),
    });
  });
});

describe("GET /api/ayllu/map — empty vault (S2.38)", () => {
  let vaultRoot: string;
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    vaultRoot = mkVault();
    fs.mkdirSync(path.join(vaultRoot, "agents"), { recursive: true });
    const started = await startApp(vaultRoot);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(async () => {
    await close();
    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("S2.38 — 200, empty: true", async () => {
    const res = await fetch(`${baseUrl}/api/ayllu/map`);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.empty).toBe(true);
    expect(body.agents).toEqual([]);
  });
});

describe("GET /api/ayllu/doc/:kind/:id — happy path (S2.39)", () => {
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const started = await startApp(STATIC_FIXTURE_ROOT);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(() => close());

  it("S2.39 — 200, {kind,id,raw} matches the exact fixture bytes (not truncated/re-serialized)", async () => {
    const expectedRaw = fs.readFileSync(
      path.join(STATIC_FIXTURE_ROOT, "agents", "agent-no-markers.md"),
      "utf-8",
    );
    const spy = vi.spyOn(fs, "readFileSync");

    const res = await fetch(`${baseUrl}/api/ayllu/doc/agent/agent-no-markers`);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ kind: "agent", id: "agent-no-markers", raw: expectedRaw });
    expect(spy).toHaveBeenCalled();

    spy.mockRestore();
  });
});

describe("route-level zod validation short-circuits before readDoc (S2.40)", () => {
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const started = await startApp(STATIC_FIXTURE_ROOT);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(() => close());

  it("S2.40 — malformed :id rejected at the route boundary, fs.readFileSync never reached", async () => {
    const spy = vi.spyOn(fs, "readFileSync");

    const res = await fetch(`${baseUrl}/api/ayllu/doc/agent/${encodeURIComponent("../escape")}`);

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe(ERROR_CODE.BAD_REQUEST);
    expect(spy).not.toHaveBeenCalled();

    spy.mockRestore();
  });
});

describe("error -> HTTP status table, representative subset over HTTP (S2.41)", () => {
  let vaultRoot: string;
  let outsideDir: string;
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    vaultRoot = mkVault();
    outsideDir = mkVault();
    writeMd(vaultRoot, "agents", "real-doc", "---\nname: real-doc\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n");

    const outsideFile = path.join(outsideDir, "outside.md");
    fs.writeFileSync(outsideFile, "outside content");
    fs.symlinkSync(outsideFile, path.join(vaultRoot, "agents", "escape-symlink.md"));

    const started = await startApp(vaultRoot);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(async () => {
    await close();
    fs.rmSync(vaultRoot, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });

  const cases: Array<{ name: string; urlPath: string; expectedStatus: number; expectedCode: string }> = [
    { name: "invalid :kind", urlPath: "/api/ayllu/doc/bogus/real-doc", expectedStatus: 400, expectedCode: ERROR_CODE.BAD_REQUEST },
    { name: "invalid :id shape", urlPath: "/api/ayllu/doc/agent/..", expectedStatus: 400, expectedCode: ERROR_CODE.BAD_REQUEST },
    { name: "well-formed :kind/:id, missing file", urlPath: "/api/ayllu/doc/agent/does-not-exist", expectedStatus: 404, expectedCode: ERROR_CODE.NOT_FOUND },
    { name: "symlink-escape vector", urlPath: "/api/ayllu/doc/agent/escape-symlink", expectedStatus: 404, expectedCode: ERROR_CODE.NOT_FOUND },
  ];

  it.each(cases)("S2.41 — $name -> $expectedStatus / $expectedCode", async ({ urlPath, expectedStatus, expectedCode }) => {
    const res = await rawGet(baseUrl, urlPath);

    expect(res.status).toBe(expectedStatus);
    expect(res.body.error?.code).toBe(expectedCode);
  });
});

describe("GET /api/ayllu/doc/:kind/:id — FILE_TOO_LARGE (REQ-20260901-S7-B AC5)", () => {
  let vaultRoot: string;
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    vaultRoot = mkVault();
    fs.mkdirSync(path.join(vaultRoot, "agents"), { recursive: true });
    fs.writeFileSync(
      path.join(vaultRoot, "agents", "huge-agent.md"),
      Buffer.alloc(MAX_READ_BYTES + 1, "a"),
    );
    writeMd(vaultRoot, "agents", "normal-agent", "---\nname: normal-agent\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n");
    const started = await startApp(vaultRoot);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(async () => {
    await close();
    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("doc exceeding the cap -> 500 FILE_TOO_LARGE, detail has only size_bytes/max_bytes (SEC5, I-B5)", async () => {
    const res = await fetch(`${baseUrl}/api/ayllu/doc/agent/huge-agent`);

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe(ERROR_CODE.FILE_TOO_LARGE);
    expect(body.error.detail).toEqual({
      size_bytes: MAX_READ_BYTES + 1,
      max_bytes: MAX_READ_BYTES,
    });
    expect(JSON.stringify(body)).not.toContain(vaultRoot);
  });

  it("a normal-size doc in the SAME vault still returns 200 (contract unchanged)", async () => {
    const res = await fetch(`${baseUrl}/api/ayllu/doc/agent/normal-agent`);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ kind: "agent", id: "normal-agent" });
  });
});

describe("VAULT_UNREADABLE (S2.42, POSIX/macOS only)", () => {
  const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
  let vaultRoot: string;
  let baseUrl: string;
  let close: () => Promise<void>;
  let agentsDir: string;

  beforeAll(async () => {
    vaultRoot = mkVault();
    agentsDir = path.join(vaultRoot, "agents");
    fs.mkdirSync(agentsDir, { recursive: true });
    fs.writeFileSync(path.join(agentsDir, "solo.md"), "---\nname: solo\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n");
    const started = await startApp(vaultRoot);
    baseUrl = started.baseUrl;
    close = started.close;
  });

  afterAll(async () => {
    try {
      fs.chmodSync(agentsDir, 0o755);
    } catch {
      // best-effort restore; teardown must not mask the real test failure
    }
    await close();
    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it.skipIf(isRoot)("S2.42 — agents/ chmod 0o000 -> 5xx VAULT_UNREADABLE, permissions restored regardless of outcome", async () => {
    fs.chmodSync(agentsDir, 0o000);
    try {
      const res = await fetch(`${baseUrl}/api/ayllu/map`);

      expect(res.status).toBeGreaterThanOrEqual(500);
      const body = await res.json();
      expect(body.error.code).toBe(ERROR_CODE.VAULT_UNREADABLE);
    } finally {
      fs.chmodSync(agentsDir, 0o755);
    }
  });
});
