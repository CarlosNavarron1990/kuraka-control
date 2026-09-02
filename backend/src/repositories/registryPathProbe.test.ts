/**
 * Unit tests for repositories/registryPathProbe.ts (Story C / REQ-20260901-S7).
 *
 * Uses REAL temp dirs (node:fs/promises + os.tmpdir()) — no mocks. All
 * fixtures are synthetic (I-A6 discipline extended to C): no live vault
 * project names, branches, or dates appear in any assertion.
 *
 * Covers SCHEMA-FROZEN-REQ-20260901-S7.md §5.2 / §10 matrix — probe: dir
 * with `.git/HEAD` · dead path · file-not-dir · dir without `.git` ·
 * `.git` as a file (worktree). Plus readBackupYaml: valid, absent,
 * malformed YAML, and the `(no-git)` sentinel round trip.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { probeRegisteredPath, readBackupYaml } from "./registryPathProbe.js";

let tempRoot: string;

beforeEach(async () => {
  tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-registrypathprobe-test-"));
});

afterEach(async () => {
  await fs.rm(tempRoot, { recursive: true, force: true });
});

describe("probeRegisteredPath", () => {
  it("should return exists:true, is_directory:true, and the parsed branch for a dir with .git/HEAD", async () => {
    // Arrange
    const projPath = path.join(tempRoot, "live-project");
    await fs.mkdir(path.join(projPath, ".git"), { recursive: true });
    await fs.writeFile(path.join(projPath, ".git", "HEAD"), "ref: refs/heads/main\n", "utf-8");

    // Act
    const result = await probeRegisteredPath(projPath);

    // Assert
    expect(result).toEqual({ exists: true, is_directory: true, head_branch: "main" });
  });

  it("should return exists:false, is_directory:null, head_branch:null for a dead path (ENOENT)", async () => {
    // Arrange
    const deadPath = path.join(tempRoot, "does-not-exist");

    // Act
    const result = await probeRegisteredPath(deadPath);

    // Assert
    expect(result).toEqual({ exists: false, is_directory: null, head_branch: null });
  });

  it("should return exists:true, is_directory:false for a registered path that is a file, not a directory", async () => {
    // Arrange
    const filePath = path.join(tempRoot, "not-a-dir.txt");
    await fs.writeFile(filePath, "content", "utf-8");

    // Act
    const result = await probeRegisteredPath(filePath);

    // Assert
    expect(result).toEqual({ exists: true, is_directory: false, head_branch: null });
  });

  it("should return exists:true, is_directory:true, head_branch:null for a dir with no .git at all", async () => {
    // Arrange
    const projPath = path.join(tempRoot, "no-git-project");
    await fs.mkdir(projPath, { recursive: true });

    // Act
    const result = await probeRegisteredPath(projPath);

    // Assert
    expect(result).toEqual({ exists: true, is_directory: true, head_branch: null });
  });

  it("should refuse a relative path and return all-null instead of statting the server cwd (F5)", async () => {
    // Arrange — a relative path (never emitted by the real registry, but the
    // contract's `path: z.string()` does not refine it)
    const relativePath = "relative/does-not-matter";

    // Act
    const result = await probeRegisteredPath(relativePath);

    // Assert — all-null classifies as "unverified", never "missing" (F5)
    expect(result).toEqual({ exists: null, is_directory: null, head_branch: null });
  });

  it("should return head_branch:null when .git is a worktree gitfile, not a directory (ENOTDIR on the join)", async () => {
    // Arrange — a real worktree checkout's `.git` is a file containing `gitdir: <path>`,
    // so `path.join(projPath, ".git", "HEAD")` resolves through a file segment.
    const projPath = path.join(tempRoot, "worktree-project");
    await fs.mkdir(projPath, { recursive: true });
    await fs.writeFile(
      path.join(projPath, ".git"),
      "gitdir: /elsewhere/.git/worktrees/worktree-project\n",
      "utf-8",
    );

    // Act
    const result = await probeRegisteredPath(projPath);

    // Assert — dir stat itself succeeds; only the nested HEAD read fails
    expect(result).toEqual({ exists: true, is_directory: true, head_branch: null });
  });
});

describe("readBackupYaml", () => {
  it("should extract last_backup_branch and last_backup from a valid backup.yaml", async () => {
    // Arrange
    await fs.writeFile(
      path.join(tempRoot, "backup.yaml"),
      "last_branch: feat/integration-s1-s9\nlast_backup: 2026-08-31\n",
      "utf-8",
    );

    // Act
    const result = await readBackupYaml(tempRoot);

    // Assert
    expect(result).toEqual({ last_backup_branch: "feat/integration-s1-s9", last_backup: "2026-08-31" });
  });

  it("should return null, null when backup.yaml is absent", async () => {
    // Arrange / Act — tempRoot has no backup.yaml
    const result = await readBackupYaml(tempRoot);

    // Assert
    expect(result).toEqual({ last_backup_branch: null, last_backup: null });
  });

  it("should return null, null for malformed YAML instead of throwing", async () => {
    // Arrange
    await fs.writeFile(path.join(tempRoot, "backup.yaml"), "not: valid: yaml: : :", "utf-8");

    // Act
    const result = await readBackupYaml(tempRoot);

    // Assert
    expect(result).toEqual({ last_backup_branch: null, last_backup: null });
  });

  it("should normalize the (no-git) sentinel to null for last_backup_branch", async () => {
    // Arrange — verbatim shape of a real (no-git) backup.yaml
    await fs.writeFile(
      path.join(tempRoot, "backup.yaml"),
      'last_branch: "(no-git)"\nlast_backup: 2026-07-01\n',
      "utf-8",
    );

    // Act
    const result = await readBackupYaml(tempRoot);

    // Assert
    expect(result).toEqual({ last_backup_branch: null, last_backup: "2026-07-01" });
  });
});
