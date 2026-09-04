/**
 * Unit tests for the projectAppends service (Story A / REQ-20260903-S7b).
 *
 * Mocks findProjectByName + findProjectDirByName at the vitest module level
 * — mirrors projectOverrides.test.ts. Uses REAL temp dirs for the
 * appendsReader integration so the ref-extraction + cycle-resolution seam
 * actually executes.
 *
 * Coverage: NOT_FOUND sentinel; a resolved ref end to end (registered
 * project fs location distinct from the vault store dir, per Technical
 * Notes "dos raíces distintas"); empty:true with no_agents_dir; ordering.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

vi.mock("../repositories/projectReader.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../repositories/projectReader.js")>();
  return { ...actual, findProjectByName: vi.fn() };
});
vi.mock("../repositories/projectRegistry.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../repositories/projectRegistry.js")>();
  return { ...actual, findProjectDirByName: vi.fn() };
});

import { getProjectAppends } from "./projectAppends.js";
import { findProjectByName } from "../repositories/projectReader.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";

const mockFindProjectByName = vi.mocked(findProjectByName);
const mockFindProjectDirByName = vi.mocked(findProjectDirByName);

let registeredPath: string; // the project's OWN fs location (ProjectSummary.path)
let storeDir: string; // the vault STORE dir (<vaultRoot>/projects/<slug>)

beforeEach(async () => {
  registeredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-svc-proj-"));
  storeDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appends-svc-store-"));
  vi.resetAllMocks();
});

afterEach(async () => {
  await fs.rm(registeredPath, { recursive: true, force: true });
  await fs.rm(storeDir, { recursive: true, force: true });
});

/** Writes a UTF-8 file, creating parent dirs as needed. */
async function _write(absPath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, content, "utf-8");
}

describe("getProjectAppends — NOT_FOUND", () => {
  it("should return NOT_FOUND when the project is not in the registry", async () => {
    mockFindProjectByName.mockResolvedValue(null);

    const result = await getProjectAppends("ghost-project", { vaultRoot: "/fake/vault" });

    expect(result).toBe("NOT_FOUND");
  });
});

describe("getProjectAppends — no_agents_dir degrades to empty (not an error)", () => {
  it("should return state:no_agents_dir, empty:true, entries:[]", async () => {
    mockFindProjectByName.mockResolvedValue({ path: registeredPath } as never);
    mockFindProjectDirByName.mockResolvedValue(storeDir);

    const result = await getProjectAppends("registered-empty", { vaultRoot: "/fake/vault" });

    expect(result).not.toBe("NOT_FOUND");
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.registered_path).toBe(registeredPath);
    expect(result.state).toBe("no_agents_dir");
    expect(result.entries).toEqual([]);
    expect(result.empty).toBe(true);
  });
});

describe("getProjectAppends — end to end ref resolution across the two roots", () => {
  it("should resolve a ref against the STORE's cycles/, not the registered project fs", async () => {
    // Arrange — the append file lives under the PROJECT'S OWN fs location...
    await _write(
      path.join(registeredPath, ".claude", "project", "agents", "final-auditor.append.md"),
      "cites REQ-20990101 here\n",
    );
    // ...but the archived cycle dir lives under the VAULT STORE dir.
    await fs.mkdir(path.join(storeDir, "cycles", "REQ-20990101"), { recursive: true });
    mockFindProjectByName.mockResolvedValue({ path: registeredPath } as never);
    mockFindProjectDirByName.mockResolvedValue(storeDir);

    // Act
    const result = await getProjectAppends("live-project", { vaultRoot: "/fake/vault" });

    // Assert
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.state).toBe("ok");
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0]?.refs).toEqual([
      { ref: "REQ-20990101", kind: "req", first_line: 1, occurrences: 1, resolution: "resolved", cycle: "REQ-20990101" },
    ]);
  });

  it("should return entries sorted by agent ascending", async () => {
    await _write(path.join(registeredPath, ".claude", "project", "agents", "zeta.append.md"), "z\n");
    await _write(path.join(registeredPath, ".claude", "project", "agents", "alpha.append.md"), "a\n");
    mockFindProjectByName.mockResolvedValue({ path: registeredPath } as never);
    mockFindProjectDirByName.mockResolvedValue(storeDir);

    const result = await getProjectAppends("live-project", { vaultRoot: "/fake/vault" });

    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.entries.map((e) => e.agent)).toEqual(["alpha", "zeta"]);
  });
});

describe("getProjectAppends — store dir not found still serves the appends (cycles resolve unresolved)", () => {
  it("should degrade cycleDirs to [] when findProjectDirByName returns null", async () => {
    await _write(
      path.join(registeredPath, ".claude", "project", "agents", "solo.append.md"),
      "REQ-20990101 cited\n",
    );
    mockFindProjectByName.mockResolvedValue({ path: registeredPath } as never);
    mockFindProjectDirByName.mockResolvedValue(null);

    const result = await getProjectAppends("live-project", { vaultRoot: "/fake/vault" });

    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.entries[0]?.refs[0]).toMatchObject({ resolution: "unresolved", cycle: null });
  });
});
