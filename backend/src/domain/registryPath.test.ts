/**
 * Unit tests for domain/registryPath.ts (Story C / REQ-20260901-S7).
 *
 * Pure functions — synthetic fixtures only, no live vault instances in any
 * assertion (I-A6 discipline extended to C). Covers
 * SCHEMA-FROZEN-REQ-20260901-S7.md §10 matrix (12 cases):
 *   parseGitHead 6 · parseLastBranch 3 · classifyRegistryPath 6 (with
 *   overlap: exists:false wins over is_directory:false, precedence step 1).
 */
import { describe, it, expect } from "vitest";
import { parseGitHead, parseLastBranch, classifyRegistryPath } from "./registryPath.js";

describe("parseGitHead", () => {
  it("should extract the branch when the ref contains a slash", () => {
    // Arrange
    const raw = "ref: refs/heads/feat/integration-s1-s9\n";

    // Act
    const result = parseGitHead(raw);

    // Assert
    expect(result).toBe("feat/integration-s1-s9");
  });

  it("should return null for a detached HEAD (bare commit hash)", () => {
    // Arrange
    const raw = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2\n";

    // Act
    const result = parseGitHead(raw);

    // Assert
    expect(result).toBeNull();
  });

  it("should return null for a worktree gitfile pointer read by mistake", () => {
    // Arrange
    const raw = "gitdir: /Users/xmn/Desarrollos/kuraka-control/.git/worktrees/xyz\n";

    // Act
    const result = parseGitHead(raw);

    // Assert
    expect(result).toBeNull();
  });

  it("should return null for an empty string", () => {
    // Arrange / Act
    const result = parseGitHead("");

    // Assert
    expect(result).toBeNull();
  });

  it("should return null when the branch group exceeds 255 characters", () => {
    // Arrange
    const longBranch = "x".repeat(256);
    const raw = `ref: refs/heads/${longBranch}\n`;

    // Act
    const result = parseGitHead(raw);

    // Assert
    expect(result).toBeNull();
  });

  it("should return null when raw is null (file absent / unreadable / too large)", () => {
    // Arrange / Act
    const result = parseGitHead(null);

    // Assert
    expect(result).toBeNull();
  });
});

describe("parseLastBranch", () => {
  it("should return the string as-is for a normal branch name", () => {
    // Arrange / Act
    const result = parseLastBranch("feat/integration-s1-s9");

    // Assert
    expect(result).toBe("feat/integration-s1-s9");
  });

  it("should return null for the framework's (no-git) sentinel", () => {
    // Arrange / Act — kuraka_common.py:118 literal
    const result = parseLastBranch("(no-git)");

    // Assert
    expect(result).toBeNull();
  });

  it("should return null for a non-string value (e.g. a number from malformed YAML)", () => {
    // Arrange / Act
    const result = parseLastBranch(42);

    // Assert
    expect(result).toBeNull();
  });
});

describe("classifyRegistryPath", () => {
  it("should return 'missing' when exists is false", () => {
    // Arrange
    const input = { exists: false, is_directory: null, head_branch: null, last_backup_branch: null };

    // Act
    const result = classifyRegistryPath(input);

    // Assert
    expect(result).toBe("missing");
  });

  it("should return 'missing' (not 'not_directory') when exists:false and is_directory:false overlap (precedence step 1)", () => {
    // Arrange — a caller that incorrectly sets both fields when the path is dead
    const input = { exists: false, is_directory: false, head_branch: null, last_backup_branch: "main" };

    // Act
    const result = classifyRegistryPath(input);

    // Assert — exists:false wins regardless of is_directory
    expect(result).toBe("missing");
  });

  it("should return 'unverified' when exists is null (stat failed for a reason other than ENOENT/ENOTDIR)", () => {
    // Arrange — e.g. EACCES; must never render as 'missing' (I-C4 / E-9)
    const input = { exists: null, is_directory: null, head_branch: null, last_backup_branch: null };

    // Act
    const result = classifyRegistryPath(input);

    // Assert
    expect(result).toBe("unverified");
  });

  it("should return 'not_directory' when exists is true and is_directory is false", () => {
    // Arrange
    const input = { exists: true, is_directory: false, head_branch: null, last_backup_branch: null };

    // Act
    const result = classifyRegistryPath(input);

    // Assert
    expect(result).toBe("not_directory");
  });

  it("should return 'unverified' when either branch is null", () => {
    // Arrange — dir exists but has no .git (no head_branch)
    const input = { exists: true, is_directory: true, head_branch: null, last_backup_branch: "main" };

    // Act
    const result = classifyRegistryPath(input);

    // Assert
    expect(result).toBe("unverified");
  });

  it("should return 'ok' when both branches are non-null and equal", () => {
    // Arrange
    const input = { exists: true, is_directory: true, head_branch: "main", last_backup_branch: "main" };

    // Act
    const result = classifyRegistryPath(input);

    // Assert
    expect(result).toBe("ok");
  });

  it("should return 'branch_differs' when both branches are non-null and differ", () => {
    // Arrange
    const input = {
      exists: true,
      is_directory: true,
      head_branch: "test/overrides-drift-badge",
      last_backup_branch: "feat/integration-s1-s9",
    };

    // Act
    const result = classifyRegistryPath(input);

    // Assert
    expect(result).toBe("branch_differs");
  });
});
