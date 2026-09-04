/**
 * Route-level integration tests for GET /api/projects/:name/agent-appends
 * (Story A / REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §5
 * ENMIENDA-R1 — served by the sibling router `routes/projectAgents.ts`).
 *
 * Spins an Express app on a random port (native fetch, no supertest) with a
 * real temp vault AND a real temp "registered path" (the project's OWN fs
 * location, distinct from the vault store dir — Technical Notes "dos
 * raíces distintas"), so the full stack (route → service → repository →
 * domain) executes without mocks. Mirrors tests/projectOverrides.test.ts.
 *
 * Cases: 200 populated (+ I-A6 no `content` field anywhere in the body) ·
 * 200 empty (no_agents_dir) · 404 unregistered project · 500 vault
 * unreadable.
 */
import { describe, it, expect, afterEach } from "vitest";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createApp } from "../src/index.js";
import { ProjectAppendsResponse } from "@kuraka-control/contracts";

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

function _makeValidProjectMd(name: string, registeredPath: string): string {
  return `---
name: ${name}
path: ${registeredPath}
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

/** Writes a UTF-8 file, creating parent dirs as needed. */
async function _write(absPath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, content, "utf-8");
}

let tempVaultRoot: string;
let tempRegisteredPath: string;
let server: http.Server;
let baseUrl: string;

afterEach(async () => {
  if (server) await _stopServer(server);
  if (tempVaultRoot) await fs.rm(tempVaultRoot, { recursive: true, force: true });
  if (tempRegisteredPath) await fs.rm(tempRegisteredPath, { recursive: true, force: true });
});

describe("GET /api/projects/:name/agent-appends — 200 populated", () => {
  it("should return a response that passes ProjectAppendsResponse zod validation and carries no content field", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-route-vault-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-route-proj-"));
    const storeDir = path.join(tempVaultRoot, "projects", "fixture-proj");
    await fs.mkdir(storeDir, { recursive: true });
    await fs.writeFile(
      path.join(storeDir, "registry.md"),
      _makeValidProjectMd("fixture-proj", tempRegisteredPath),
      "utf-8",
    );
    await fs.mkdir(path.join(storeDir, "cycles", "REQ-20990101"), { recursive: true });
    await _write(
      path.join(tempRegisteredPath, ".claude", "project", "agents", "final-auditor.append.md"),
      "## Motivo\nAjuste por REQ-20990101\n",
    );
    await _write(path.join(tempVaultRoot, "agents", "final-auditor.md"), "framework body");
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/fixture-proj/agent-appends`);
    const rawText = await response.text();
    const body: unknown = JSON.parse(rawText);

    // Assert — shape
    expect(response.status).toBe(200);
    const parsed = ProjectAppendsResponse.parse(body);
    expect(parsed.name).toBe("fixture-proj");
    expect(parsed.registered_path).toBe(tempRegisteredPath);
    expect(parsed.state).toBe("ok");
    expect(parsed.empty).toBe(false);
    expect(parsed.entries).toHaveLength(1);
    expect(parsed.entries[0]).toMatchObject({
      agent: "final-auditor",
      rel_path: "agents/final-auditor.append.md",
      framework_agent_exists: true,
      readable: true,
      headings: ["Motivo"],
    });
    expect(parsed.entries[0]?.refs[0]).toMatchObject({
      ref: "REQ-20990101",
      resolution: "resolved",
      cycle: "REQ-20990101",
    });

    // Assert — I-A6: the listing never carries a body/content field
    expect(rawText).not.toContain('"content"');
  });
});

describe("GET /api/projects/:name/agent-appends — 200 empty (no_agents_dir)", () => {
  it("should return state:no_agents_dir, empty:true, entries:[] for a registered project with no layer agents dir", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-route-empty-vault-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-route-empty-proj-"));
    const storeDir = path.join(tempVaultRoot, "projects", "empty-proj");
    await fs.mkdir(storeDir, { recursive: true });
    await fs.writeFile(
      path.join(storeDir, "registry.md"),
      _makeValidProjectMd("empty-proj", tempRegisteredPath),
      "utf-8",
    );
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/empty-proj/agent-appends`);
    const body: unknown = await response.json();

    // Assert
    expect(response.status).toBe(200);
    const parsed = ProjectAppendsResponse.parse(body);
    expect(parsed.state).toBe("no_agents_dir");
    expect(parsed.entries).toEqual([]);
    expect(parsed.empty).toBe(true);
  });
});

describe("GET /api/projects/:name/agent-appends — 404 unregistered project", () => {
  it("should return 404 NOT_FOUND for a project not in the registry", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-route-404-"));
    await fs.mkdir(path.join(tempVaultRoot, "projects"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/ghost/agent-appends`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});

describe("GET /api/projects/:name/agent-appends — 500 vault unreadable", () => {
  it("should return 500 VAULT_UNREADABLE when the vault projects/ dir is missing", async () => {
    // Arrange
    const nonExistentVault = path.join(os.tmpdir(), "kuraka-appends-route-missing-" + Date.now());
    const started = await _startServer(createApp({ vaultRoot: nonExistentVault }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/anything/agent-appends`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(500);
    expect(body.error.code).toBe("VAULT_UNREADABLE");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET /api/projects/:name/overrides/diff — Story D (AC5)
// ═══════════════════════════════════════════════════════════════════════════

/** Registers `name` in a temp vault store dir and returns that store dir. */
async function _registerProject(vaultRoot: string, name: string, registeredPath: string): Promise<string> {
  const storeDir = path.join(vaultRoot, "projects", name);
  await fs.mkdir(storeDir, { recursive: true });
  await fs.writeFile(path.join(storeDir, "registry.md"), _makeValidProjectMd(name, registeredPath), "utf-8");
  return storeDir;
}

describe("GET /api/projects/:name/overrides/diff — 200 divergent (populated)", () => {
  it("should return a response passing OverrideDiffResponse zod validation with non-empty hunks", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-vault-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-proj-"));
    const storeDir = await _registerProject(tempVaultRoot, "fixture-proj", tempRegisteredPath);
    await _write(path.join(storeDir, "overrides", "claude", "agents", "story-refiner.md"), "override body\n");
    await _write(path.join(tempVaultRoot, "agents", "story-refiner.md"), "vault body\n");
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(
      `${baseUrl}/api/projects/fixture-proj/overrides/diff?platform=claude&path=agents%2Fstory-refiner.md`,
    );
    const body: unknown = await response.json();

    // Assert
    expect(response.status).toBe(200);
    const { OverrideDiffResponse } = await import("@kuraka-control/contracts");
    const parsed = OverrideDiffResponse.parse(body);
    expect(parsed.comparison).toBe("divergent");
    expect(parsed.hunks.length).toBeGreaterThan(0);
    // I-D5 — no absolute path (projectDir) anywhere in the body.
    expect(JSON.stringify(parsed)).not.toContain(storeDir);
  });
});

describe("GET /api/projects/:name/overrides/diff — 400 invalid query", () => {
  it("should return 400 BAD_REQUEST when platform is missing", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-400a-"));
    await fs.mkdir(path.join(tempVaultRoot, "projects"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/anything/overrides/diff?path=agents%2Fx.md`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(400);
    expect(body.error.code).toBe("BAD_REQUEST");
  });

  it("should return 400 BAD_REQUEST when path is empty (before the registry is touched)", async () => {
    // Arrange — projects/ dir absent entirely: proves BAD_REQUEST is returned
    // before any registry lookup would even be attempted.
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-400b-"));
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(`${baseUrl}/api/projects/anything/overrides/diff?platform=claude&path=`);
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(400);
    expect(body.error.code).toBe("BAD_REQUEST");
  });
});

describe("GET /api/projects/:name/overrides/diff — 403 path escapes the store", () => {
  it("should return 403 PATH_FORBIDDEN for a path with a parent-directory traversal segment", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-403a-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-403a-proj-"));
    const storeDir = await _registerProject(tempVaultRoot, "fixture-proj", tempRegisteredPath);
    // The "claude" platform dirent must exist so platform resolution
    // succeeds and rel-validation (Step 1) is reached at all.
    await fs.mkdir(path.join(storeDir, "overrides", "claude"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(
      `${baseUrl}/api/projects/fixture-proj/overrides/diff?platform=claude&path=..%2F..%2Fetc%2Fpasswd`,
    );
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(403);
    expect(body.error.code).toBe("PATH_FORBIDDEN");
  });

  it("should return 403 PATH_FORBIDDEN for a symlink escaping the override platform dir", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-403b-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-403b-proj-"));
    const storeDir = await _registerProject(tempVaultRoot, "fixture-proj", tempRegisteredPath);
    const platformDir = path.join(storeDir, "overrides", "claude", "agents");
    await fs.mkdir(platformDir, { recursive: true });
    const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-outside-"));
    await fs.writeFile(path.join(outsideDir, "secret.md"), "secret", "utf-8");
    await fs.symlink(path.join(outsideDir, "secret.md"), path.join(platformDir, "escape.md"));
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(
      `${baseUrl}/api/projects/fixture-proj/overrides/diff?platform=claude&path=agents%2Fescape.md`,
    );
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(403);
    expect(body.error.code).toBe("PATH_FORBIDDEN");

    // Cleanup
    await fs.rm(outsideDir, { recursive: true, force: true });
  });

  it("should return 403 PATH_FORBIDDEN for a NUL byte in path", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-403c-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-403c-proj-"));
    const storeDir = await _registerProject(tempVaultRoot, "fixture-proj", tempRegisteredPath);
    await fs.mkdir(path.join(storeDir, "overrides", "claude"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(
      `${baseUrl}/api/projects/fixture-proj/overrides/diff?platform=claude&path=agents%2Fx.md%00evil`,
    );
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(403);
    expect(body.error.code).toBe("PATH_FORBIDDEN");
  });
});

describe("GET /api/projects/:name/overrides/diff — 404 not found", () => {
  it("should return 404 NOT_FOUND for an unregistered project", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-404a-"));
    await fs.mkdir(path.join(tempVaultRoot, "projects"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(
      `${baseUrl}/api/projects/ghost/overrides/diff?platform=claude&path=agents%2Fx.md`,
    );
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("should return 404 NOT_FOUND when the file does not exist under a valid platform dir", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-404b-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-404b-proj-"));
    const storeDir = await _registerProject(tempVaultRoot, "fixture-proj", tempRegisteredPath);
    await fs.mkdir(path.join(storeDir, "overrides", "claude"), { recursive: true });
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act
    const response = await fetch(
      `${baseUrl}/api/projects/fixture-proj/overrides/diff?platform=claude&path=agents%2Fnonexistent.md`,
    );
    const body = (await response.json()) as { error: { code: string } };

    // Assert
    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});

describe("GET /api/projects/:name/overrides/diff — response body carries no projectDir absolute path", () => {
  it("should never include the server's absolute projectDir in any 200 body field", async () => {
    // Arrange
    tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-noabs-"));
    tempRegisteredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diff-route-noabs-proj-"));
    const storeDir = await _registerProject(tempVaultRoot, "fixture-proj", tempRegisteredPath);
    await _write(path.join(storeDir, "overrides", "claude", "commands", "kuraka.md"), "custom\n");
    const started = await _startServer(createApp({ vaultRoot: tempVaultRoot }));
    server = started.server;
    baseUrl = started.baseUrl;

    // Act — no_baseline (commands/kuraka.md has no vault counterpart written)
    const response = await fetch(
      `${baseUrl}/api/projects/fixture-proj/overrides/diff?platform=claude&path=commands%2Fkuraka.md`,
    );
    const rawText = await response.text();

    // Assert
    expect(response.status).toBe(200);
    expect(rawText).not.toContain(storeDir);
    expect(rawText).not.toContain(tempVaultRoot);
  });
});
