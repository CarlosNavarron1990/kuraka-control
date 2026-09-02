/**
 * Unit tests for the projectOverrides service (Story A / REQ-20260901-S7).
 *
 * Mocks findProjectDirByName (from projectRegistry) at the vitest module
 * level — mirrors projectCycles.test.ts. Uses a REAL temp dir for the
 * overridesReader integration to exercise the actual seam.
 *
 * Coverage: NOT_FOUND sentinel; empty:true with an empty overrides/;
 * hash is 12 lowercase hex characters end to end.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

vi.mock("../repositories/projectRegistry.js", () => ({
  findProjectDirByName: vi.fn(),
  VaultUnreadableError: class VaultUnreadableError extends Error {},
}));

import { getProjectOverrides } from "./projectOverrides.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";

const mockFindProjectDirByName = vi.mocked(findProjectDirByName);

let tempProjectDir: string;

beforeEach(async () => {
  tempProjectDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-overrides-svc-test-"));
  vi.resetAllMocks();
});

afterEach(async () => {
  await fs.rm(tempProjectDir, { recursive: true, force: true });
});

describe("getProjectOverrides — NOT_FOUND", () => {
  it("should return NOT_FOUND when the project is not in the registry", async () => {
    // Arrange
    mockFindProjectDirByName.mockResolvedValue(null);

    // Act
    const result = await getProjectOverrides("ghost-project", { vaultRoot: "/fake/vault" });

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});

describe("getProjectOverrides — empty overrides/ (AC8)", () => {
  it("should return empty:true and platforms:[] when overrides/ is absent", async () => {
    // Arrange — tempProjectDir exists but has no overrides/ subdir
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getProjectOverrides("registered-empty", { vaultRoot: "/fake/vault" });

    // Assert
    expect(result).not.toBe("NOT_FOUND");
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.name).toBe("registered-empty");
    expect(result.platforms).toEqual([]);
    expect(result.empty).toBe(true);
  });
});

describe("getProjectOverrides — platform dir present but no entries (AC8)", () => {
  it("should return empty:true when every platform's entries array is empty, even though platforms is not []", async () => {
    // Arrange — a real "claude" platform dir with none of agents/skills/commands
    // populated: listOverridePlatforms returns [{ platform: "claude", entries: [], ... }],
    // exercising the `every(p => p.entries.length === 0)` branch the [] fixture above cannot.
    await fs.mkdir(path.join(tempProjectDir, "overrides", "claude"), { recursive: true });
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getProjectOverrides("registered-empty-platform", { vaultRoot: "/fake/vault" });

    // Assert
    expect(result).not.toBe("NOT_FOUND");
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.platforms).toHaveLength(1);
    expect(result.platforms[0]?.entries).toEqual([]);
    expect(result.empty).toBe(true);
  });
});

describe("getProjectOverrides — happy path", () => {
  it("should hash the stored override as 12 lowercase hex characters", async () => {
    // Arrange
    const overridePath = path.join(tempProjectDir, "overrides", "claude", "agents", "x.md");
    await fs.mkdir(path.dirname(overridePath), { recursive: true });
    await fs.writeFile(overridePath, "content", "utf-8");
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getProjectOverrides("some-project", { vaultRoot: "/fake/vault" });

    // Assert
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.empty).toBe(false);
    const hash = result.platforms[0]?.entries[0]?.hash;
    expect(hash).toMatch(/^[0-9a-f]{12}$/);
  });
});
