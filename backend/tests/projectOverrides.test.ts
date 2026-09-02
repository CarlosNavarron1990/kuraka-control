/**
 * Route-level integration tests for GET /api/projects/:name/overrides
 * (Story A / REQ-20260901-S7, tab Agentes).
 *
 * Spins an Express app on a random port (native fetch, no supertest) with a
 * real temp vault, so the full stack (route → service → repository →
 * domain) executes without mocks. Mirrors tests/projects.test.ts.
 *
 * Cases: 200 populated · 404 unregistered project · 500 vault unreadable.
 */
import { describe, it, expect, afterEach } from "vitest";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createApp } from "../src/index.js";
import { ProjectOverridesResponse } from "@kuraka-control/contracts";

async function _startServer(
  app: ReturnType<typeof createApp>,
): Promise<{ server: http.Server; baseUrl: string }> {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function _stopServer(server: http.Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

function _makeValidProjectMd(name: string): string {
  return `---
name: ${name}
path: /Users/xmn/Desarrollos/${name}
stack: express / react
kuraka_version: "0.3.4"
has_project_layer: true
default_mode: normal
status: active
repo_url: https://github.com/org/${name}
focus_scope:
last_mount: 2026-06-01
last_sync:
tags:
  - backend
---

# ${name}
`;
}

let tempVaultRoot: string;
let server: http.Server;
let baseUrl: string;

afterEach(async () => {
  if (server) await _stopServer(server);
  if (tempVaultRoot) await fs.rm(tempVaultRoot, { recursive: true, force: true });
});

describe("GET /api/projects/:name/overrides — 200 populated", () => {
  it("should return a response that passes ProjectOverridesResponse zod validation, empty:false", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-overrides-route-test-"));
    const projectDir = path.join(tempVaultRoot, "projects", "fixture-proj");
    await fs.mkdir(projectDir, { recursive: true });
    await fs.writeFile(
      path.join(projectDir, "registry.md"),
      _makeValidProjectMd("fixture-proj"),
      "utf-8",
    );
    const overridePath = path.join(projectDir, "overrides", "claude", "agents", "x.md");
    await fs.mkdir(path.dirname(overridePath), { recursive: true });
    await fs.writeFile(overridePath, "content", "utf-8");
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/fixture-proj/overrides`);
    const body: unknown = await response.json();

    // Assert
    expect(response.status).toBe(200);
    expect(() => ProjectOverridesResponse.parse(body)).not.toThrow();
    const parsed = ProjectOverridesResponse.parse(body);
    expect(parsed.name).toBe("fixture-proj");
    expect(parsed.empty).toBe(false);
    expect(parsed.platforms[0]?.entries[0]?.comparison).toBe("no_baseline");
  });
});

describe("GET /api/projects/:name/overrides — 404 unregistered project", () => {
  it("should return 404 NOT_FOUND for a project not in the registry", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-overrides-route-404-"));
    await fs.mkdir(path.join(tempVaultRoot, "projects"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/ghost/overrides`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});

describe("GET /api/projects/:name/overrides — 500 vault unreadable", () => {
  it("should return 500 VAULT_UNREADABLE when the vault projects/ dir is missing", async () => {
    // Arrange
    const nonExistentVault = path.join(os.tmpdir(), "kuraka-overrides-route-missing-" + Date.now());
    const started = await _startServer(createApp({ vaultRoot: nonExistentVault }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/anything/overrides`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(500);
    expect(body.error.code).toBe("VAULT_UNREADABLE");
  });
});
