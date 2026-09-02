/**
 * Route-level integration tests for GET /api/projects/:name/registry-path
 * (Story C / REQ-20260901-S7, header badge).
 *
 * Spins an Express app on a random port (native fetch, no supertest) with a
 * real temp vault AND a real temp "project" dir with its own `.git/HEAD`,
 * so the full stack (route → service → repository → domain) executes
 * without mocks. Mirrors tests/projectOverrides.test.ts.
 *
 * Cases: 200 branch_differs (full round trip through a real .git/HEAD +
 * backup.yaml) · 404 unregistered project · 500 vault unreadable.
 */
import { describe, it, expect, afterEach } from "vitest";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createApp } from "../src/index.js";
import { RegistryPathCheck } from "@kuraka-control/contracts";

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

function _makeValidProjectMd(name: string, projectPath: string): string {
  return `---
name: ${name}
path: ${projectPath}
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
let tempProjectPath: string;
let server: http.Server;
let baseUrl: string;

afterEach(async () => {
  if (server) await _stopServer(server);
  if (tempVaultRoot) await fs.rm(tempVaultRoot, { recursive: true, force: true });
  if (tempProjectPath) await fs.rm(tempProjectPath, { recursive: true, force: true });
});

describe("GET /api/projects/:name/registry-path — 200 branch_differs", () => {
  it("should return a response that passes RegistryPathCheck zod validation with status branch_differs", async () => {
    // Arrange — a registered project whose live .git/HEAD disagrees with backup.yaml
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-registrypath-route-test-"));
    tempProjectPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-registrypath-project-"));
    await fs.mkdir(path.join(tempProjectPath, ".git"), { recursive: true });
    await fs.writeFile(
      path.join(tempProjectPath, ".git", "HEAD"),
      "ref: refs/heads/test/overrides-drift-badge\n",
      "utf-8",
    );

    const projectDir = path.join(tempVaultRoot, "projects", "fixture-proj");
    await fs.mkdir(projectDir, { recursive: true });
    await fs.writeFile(
      path.join(projectDir, "registry.md"),
      _makeValidProjectMd("fixture-proj", tempProjectPath),
      "utf-8",
    );
    await fs.writeFile(
      path.join(projectDir, "backup.yaml"),
      "last_branch: feat/integration-s1-s9\nlast_backup: 2026-08-31\n",
      "utf-8",
    );

    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/fixture-proj/registry-path`);
    const body: unknown = await response.json();

    // Assert
    expect(response.status).toBe(200);
    const parsed = RegistryPathCheck.parse(body);
    expect(parsed.name).toBe("fixture-proj");
    expect(parsed.registered_path).toBe(tempProjectPath);
    expect(parsed.head_branch).toBe("test/overrides-drift-badge");
    expect(parsed.last_backup_branch).toBe("feat/integration-s1-s9");
    expect(parsed.status).toBe("branch_differs");
  });
});

describe("GET /api/projects/:name/registry-path — 404 unregistered project", () => {
  it("should return 404 NOT_FOUND for a project not in the registry", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-registrypath-route-404-"));
    await fs.mkdir(path.join(tempVaultRoot, "projects"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/ghost/registry-path`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});

describe("GET /api/projects/:name/registry-path — 500 vault unreadable", () => {
  it("should return 500 VAULT_UNREADABLE when the vault projects/ dir is missing", async () => {
    // Arrange
    const nonExistentVault = path.join(os.tmpdir(), "kuraka-registrypath-route-missing-" + Date.now());
    const started = await _startServer(createApp({ vaultRoot: nonExistentVault }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/anything/registry-path`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(500);
    expect(body.error.code).toBe("VAULT_UNREADABLE");
  });
});
