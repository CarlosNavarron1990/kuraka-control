/**
 * Unit tests for the overrideDiff service (Story D / REQ-20260903-S7b).
 *
 * Mocks findProjectDirByName (mirrors projectOverrides.test.ts / T1 pattern);
 * uses a REAL temp dir for the readOverridePair integration underneath, so
 * the service → repository → domain seam actually executes.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

vi.mock("../repositories/projectRegistry.js", () => ({
  findProjectDirByName: vi.fn(),
  VaultUnreadableError: class VaultUnreadableError extends Error {},
}));

import { getOverrideDiff } from "./overrideDiff.js";
import { findProjectDirByName } from "../repositories/projectRegistry.js";

const mockFindProjectDirByName = vi.mocked(findProjectDirByName);

let tempProjectDir: string;
let tempVaultRoot: string;

beforeEach(async () => {
  tempProjectDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diffsvc-proj-"));
  tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diffsvc-vault-"));
  vi.resetAllMocks();
});

afterEach(async () => {
  await fs.rm(tempProjectDir, { recursive: true, force: true });
  await fs.rm(tempVaultRoot, { recursive: true, force: true });
});

describe("getOverrideDiff — NOT_FOUND: unregistered project", () => {
  it("should return NOT_FOUND when the project is not in the registry", async () => {
    // Arrange
    mockFindProjectDirByName.mockResolvedValue(null);

    // Act
    const result = await getOverrideDiff("ghost-project", "claude", "agents/x.md", { vaultRoot: tempVaultRoot });

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});

describe("getOverrideDiff — happy path: divergent override", () => {
  it("should return a fully-typed OverrideDiffResponse with hunks for a divergent claude override", async () => {
    // Arrange
    await fs.mkdir(path.join(tempProjectDir, "overrides", "claude", "agents"), { recursive: true });
    await fs.writeFile(
      path.join(tempProjectDir, "overrides", "claude", "agents", "story-refiner.md"),
      "override body\n",
      "utf-8",
    );
    await fs.mkdir(path.join(tempVaultRoot, "agents"), { recursive: true });
    await fs.writeFile(path.join(tempVaultRoot, "agents", "story-refiner.md"), "vault body\n", "utf-8");
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getOverrideDiff("fixture-proj", "claude", "agents/story-refiner.md", {
      vaultRoot: tempVaultRoot,
    });

    // Assert
    if (result === "NOT_FOUND" || result === "FORBIDDEN" || result === "BAD_REQUEST") {
      throw new Error(`unreachable sentinel: ${result}`);
    }
    expect(result.name).toBe("fixture-proj");
    expect(result.platform).toBe("claude");
    expect(result.rel_path).toBe("agents/story-refiner.md");
    expect(result.comparison).toBe("divergent");
    expect(result.hunks.length).toBeGreaterThan(0);
    expect(result.hunks[0]?.lines.every((l) => ["context", "add", "del"].includes(l.kind))).toBe(true);
    expect(result.truncated).toBe(false);
    expect(result.empty).toBe(false);
    // No absolute filesystem path leaks into the response (I-D5).
    expect(JSON.stringify(result)).not.toContain(tempProjectDir);
    expect(JSON.stringify(result)).not.toContain(tempVaultRoot);
  });
});

describe("getOverrideDiff — pass-through sentinels from the repository", () => {
  it("should return FORBIDDEN when the repository reports a contained-path escape", async () => {
    // Arrange
    await fs.mkdir(path.join(tempProjectDir, "overrides", "claude", "agents"), { recursive: true });
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getOverrideDiff("fixture-proj", "claude", "../../etc/passwd", { vaultRoot: tempVaultRoot });

    // Assert
    expect(result).toBe("FORBIDDEN");
  });

  it("should return NOT_FOUND when the requested platform has no matching dirent", async () => {
    // Arrange
    await fs.mkdir(path.join(tempProjectDir, "overrides", "claude"), { recursive: true });
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getOverrideDiff("fixture-proj", "antigravity", "agents/x.md", { vaultRoot: tempVaultRoot });

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});
