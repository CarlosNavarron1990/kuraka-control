/**
 * Unit tests for the projectRegistryPath service (Story C / REQ-20260901-S7).
 *
 * Mocks the repository seams at the vitest module level — mirrors
 * projectOverrides.test.ts. Covers: ok status end to end; unverified when
 * backup.yaml is absent; NOT_FOUND without ever calling the probe (I-C2 —
 * proves `stat` never runs for an unregistered name).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ProjectSummary } from "@kuraka-control/contracts";

vi.mock("../repositories/projectReader.js", () => ({
  findProjectByName: vi.fn(),
}));
vi.mock("../repositories/projectRegistry.js", () => ({
  findProjectDirByName: vi.fn(),
}));
vi.mock("../repositories/registryPathProbe.js", () => ({
  probeRegisteredPath: vi.fn(),
  readBackupYaml: vi.fn(),
}));

import { getRegistryPathCheck } from "./projectRegistryPath.js";
import { findProjectByName } from "../repositories/projectReader.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";
import { probeRegisteredPath, readBackupYaml } from "../repositories/registryPathProbe.js";

const mockFindByName = vi.mocked(findProjectByName);
const mockFindDirByName = vi.mocked(findProjectDirByName);
const mockProbe = vi.mocked(probeRegisteredPath);
const mockReadBackup = vi.mocked(readBackupYaml);

/** Builds a minimally-valid ProjectSummary fixture (synthetic — I-A6). */
function _makeSummary(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    name: "fixture-proj",
    path: "/synthetic/fixture-proj",
    stack: "express / react",
    kuraka_version: "0.3.4",
    has_project_layer: true,
    default_mode: "normal",
    status: "active",
    repo_url: null,
    focus_scope: null,
    last_mount: "2026-06-01",
    last_sync: null,
    tags: [],
    governance: "project",
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("getRegistryPathCheck — ok", () => {
  it("should return status ok and echo registered_path/last_mount from the summary", async () => {
    // Arrange
    mockFindByName.mockResolvedValue(_makeSummary({ name: "fixture-proj", path: "/synthetic/fixture-proj" }));
    mockFindDirByName.mockResolvedValue("/vault/projects/fixture-proj");
    mockProbe.mockResolvedValue({ exists: true, is_directory: true, head_branch: "main" });
    mockReadBackup.mockResolvedValue({ last_backup_branch: "main", last_backup: "2026-06-01" });

    // Act
    const result = await getRegistryPathCheck("fixture-proj", { vaultRoot: "/vault" });

    // Assert
    expect(result).not.toBe("NOT_FOUND");
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.status).toBe("ok");
    expect(result.registered_path).toBe("/synthetic/fixture-proj");
    expect(result.last_mount).toBe("2026-06-01");
    expect(mockProbe).toHaveBeenCalledWith("/synthetic/fixture-proj");
  });
});

describe("getRegistryPathCheck — unverified without backup.yaml", () => {
  it("should return status unverified when the project has never been backed up", async () => {
    // Arrange — dir exists with a real branch, but the vault store has no backup.yaml
    mockFindByName.mockResolvedValue(_makeSummary());
    mockFindDirByName.mockResolvedValue("/vault/projects/fixture-proj");
    mockProbe.mockResolvedValue({ exists: true, is_directory: true, head_branch: "main" });
    mockReadBackup.mockResolvedValue({ last_backup_branch: null, last_backup: null });

    // Act
    const result = await getRegistryPathCheck("fixture-proj", { vaultRoot: "/vault" });

    // Assert
    expect(result).not.toBe("NOT_FOUND");
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.status).toBe("unverified");
    expect(result.last_backup).toBeNull();
  });
});

describe("getRegistryPathCheck — NOT_FOUND", () => {
  it("should return NOT_FOUND and never call the probe (I-C2: no stat for an unregistered name)", async () => {
    // Arrange
    mockFindByName.mockResolvedValue(null);

    // Act
    const result = await getRegistryPathCheck("..", { vaultRoot: "/vault" });

    // Assert
    expect(result).toBe("NOT_FOUND");
    expect(mockProbe).not.toHaveBeenCalled();
    expect(mockFindDirByName).not.toHaveBeenCalled();
    expect(mockReadBackup).not.toHaveBeenCalled();
  });
});
