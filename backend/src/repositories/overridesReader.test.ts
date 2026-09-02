/**
 * Unit tests for repositories/overridesReader.ts (Story A / REQ-20260901-S7).
 *
 * Uses REAL temp dirs (node:fs/promises + os.tmpdir()) — no mocks except a
 * targeted partial mock of `readTextBounded` for the "not_comparable never
 * reads the baseline" invariant (I-A3). All fixtures are synthetic (I-A6):
 * no live vault project names, dates, or counts appear in any assertion.
 *
 * Covers SCHEMA-FROZEN-REQ-20260901-S7.md §5.1 / §10 matrix (9 cases):
 *   - two platforms (MECANISMO)              - symlink excluded (I-A2)
 *   - extra category dir ignored             - depth 4 → truncated
 *   - 501 entries → truncated at 500         - platform readdir fails → omitted + stderr
 *   - override > cap → unreadable, row kept  - antigravity never reads the baseline (spy, I-A3)
 *   - absent overrides/ → []
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { listOverridePlatforms, MAX_OVERRIDE_ENTRIES } from "./overridesReader.js";
import { MAX_READ_BYTES } from "./boundedRead.js";

vi.mock("./boundedRead.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./boundedRead.js")>();
  return { ...actual, readTextBounded: vi.fn(actual.readTextBounded) };
});
import { readTextBounded } from "./boundedRead.js";

// ---------------------------------------------------------------------------
// Temp vault lifecycle
// ---------------------------------------------------------------------------

let vaultRoot: string;
let projectDir: string;

beforeEach(async () => {
  vaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-overridesreader-test-"));
  projectDir = path.join(vaultRoot, "projects", "fixture-proj");
  await fs.mkdir(projectDir, { recursive: true });
  vi.mocked(readTextBounded).mockClear();
});

afterEach(async () => {
  await fs.rm(vaultRoot, { recursive: true, force: true });
});

/** Writes a UTF-8 file, creating parent dirs as needed. */
async function _write(absPath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, content, "utf-8");
}

// ---------------------------------------------------------------------------

describe("listOverridePlatforms — absent overrides/", () => {
  it("should return [] when overrides/ does not exist", async () => {
    const result = await listOverridePlatforms(projectDir, vaultRoot);
    expect(result).toEqual([]);
  });
});

describe("listOverridePlatforms — two platforms, alphabetical (MECANISMO)", () => {
  it("should return one entry per platform, sorted by name", async () => {
    // Arrange
    await _write(path.join(projectDir, "overrides", "claude", "agents", "x.md"), "hola");
    await _write(path.join(projectDir, "overrides", "antigravity", "skills", "y.md"), "hola");

    // Act
    const result = await listOverridePlatforms(projectDir, vaultRoot);

    // Assert
    expect(result.map((p) => p.platform)).toEqual(["antigravity", "claude"]);
    expect(result[0]?.entries).toHaveLength(1);
    expect(result[1]?.entries).toHaveLength(1);
  });
});

describe("listOverridePlatforms — symlink excluded (I-A2)", () => {
  it("should not list a symlinked file and should not throw", async () => {
    // Arrange
    const realFile = path.join(projectDir, "overrides", "claude", "agents", "real.md");
    await _write(realFile, "content");
    await fs.symlink(realFile, path.join(projectDir, "overrides", "claude", "agents", "link.md"));

    // Act
    const [claude] = await listOverridePlatforms(projectDir, vaultRoot);
    if (claude === undefined) throw new Error("unreachable");

    // Assert
    expect(claude.entries.map((e) => e.name)).toEqual(["real"]);
  });
});

describe("listOverridePlatforms — extra category dir ignored", () => {
  it("should not walk a directory other than agents/skills/commands", async () => {
    // Arrange
    await _write(path.join(projectDir, "overrides", "claude", "agents", "a.md"), "x");
    await _write(path.join(projectDir, "overrides", "claude", "hooks", "h.md"), "should be ignored");

    // Act
    const [claude] = await listOverridePlatforms(projectDir, vaultRoot);
    if (claude === undefined) throw new Error("unreachable");

    // Assert
    expect(claude.entries).toHaveLength(1);
    expect(claude.entries[0]?.name).toBe("a");
  });
});

describe("listOverridePlatforms — depth > 3 under a category → truncated", () => {
  it("should stop descending and set truncated: true", async () => {
    // Arrange — agents/a/b/c/d/deep.md nests 4 directories under agents/
    await _write(
      path.join(projectDir, "overrides", "claude", "agents", "a", "b", "c", "d", "deep.md"),
      "x",
    );

    // Act
    const [claude] = await listOverridePlatforms(projectDir, vaultRoot);
    if (claude === undefined) throw new Error("unreachable");

    // Assert
    expect(claude.truncated).toBe(true);
    expect(claude.entries).toHaveLength(0);
  });
});

describe("listOverridePlatforms — entry cap (MAX_OVERRIDE_ENTRIES)", () => {
  it("should cap at 500 entries and set truncated: true for 501 files", async () => {
    // Arrange
    const catDir = path.join(projectDir, "overrides", "claude", "agents");
    await fs.mkdir(catDir, { recursive: true });
    const writes = Array.from({ length: MAX_OVERRIDE_ENTRIES + 1 }, (_, i) =>
      fs.writeFile(path.join(catDir, `f${String(i).padStart(4, "0")}.md`), "x", "utf-8"),
    );
    await Promise.all(writes);

    // Act
    const [claude] = await listOverridePlatforms(projectDir, vaultRoot);
    if (claude === undefined) throw new Error("unreachable");

    // Assert
    expect(claude.entries).toHaveLength(MAX_OVERRIDE_ENTRIES);
    expect(claude.truncated).toBe(true);
  });
});

describe("listOverridePlatforms — override too large → unreadable, row kept", () => {
  it("should keep the row with hash/size_bytes/lines null and comparison unreadable", async () => {
    // Arrange
    const overridePath = path.join(projectDir, "overrides", "claude", "agents", "big.md");
    await fs.mkdir(path.dirname(overridePath), { recursive: true });
    await fs.writeFile(overridePath, Buffer.alloc(MAX_READ_BYTES + 1));

    // Act
    const [claude] = await listOverridePlatforms(projectDir, vaultRoot);
    if (claude === undefined) throw new Error("unreachable");

    // Assert
    expect(claude.entries).toHaveLength(1);
    const row = claude.entries[0];
    if (row === undefined) throw new Error("unreachable");
    expect(row.comparison).toBe("unreadable");
    expect(row.hash).toBeNull();
    expect(row.size_bytes).toBeNull();
    expect(row.lines).toBeNull();
  });
});

describe("listOverridePlatforms — claude override diverges from the vault baseline", () => {
  it("should mark the row divergent, report baseline_lines, and read the vault baseline exactly once", async () => {
    // Arrange — vault and override content differ (claude IS comparable, I-A3's counterpart)
    await _write(path.join(vaultRoot, "agents", "x.md"), "a\n");
    await _write(path.join(projectDir, "overrides", "claude", "agents", "x.md"), "b\n");

    // Act
    const [claude] = await listOverridePlatforms(projectDir, vaultRoot);
    if (claude === undefined) throw new Error("unreachable");
    const row = claude.entries[0];
    if (row === undefined) throw new Error("unreachable");

    // Assert
    expect(row.comparison).toBe("divergent");
    expect(row.baseline_lines).toBe(1);
    const vaultBaselinePath = path.join(vaultRoot, "agents", "x.md");
    const vaultReads = vi.mocked(readTextBounded).mock.calls.filter(([p]) => p === vaultBaselinePath);
    expect(vaultReads).toHaveLength(1);
  });
});

describe("listOverridePlatforms — not_comparable never reads the baseline (I-A3)", () => {
  it("should never call readTextBounded on a vault path for a non-claude platform", async () => {
    // Arrange — a real baseline exists in the vault, but the platform is antigravity
    await _write(path.join(vaultRoot, "agents", "x.md"), "vault content");
    await _write(path.join(projectDir, "overrides", "antigravity", "agents", "x.md"), "override content");

    // Act
    const [antigravity] = await listOverridePlatforms(projectDir, vaultRoot);
    if (antigravity === undefined) throw new Error("unreachable");
    const row = antigravity.entries[0];
    if (row === undefined) throw new Error("unreachable");

    // Assert
    expect(row.comparison).toBe("not_comparable");
    expect(row.baseline_lines).toBeNull();
    const vaultBaselinePath = path.join(vaultRoot, "agents", "x.md");
    const vaultReads = vi.mocked(readTextBounded).mock.calls.filter(([p]) => p === vaultBaselinePath);
    expect(vaultReads).toHaveLength(0);
  });
});

describe("listOverridePlatforms — platform readdir failure omits it, siblings served (AC9)", () => {
  it("should skip an unreadable platform and still return the others, with stderr", async () => {
    if (process.getuid && process.getuid() === 0) return; // root bypasses permissions — skip

    // Arrange
    const brokenAgents = path.join(projectDir, "overrides", "broken", "agents");
    await _write(path.join(brokenAgents, "x.md"), "x");
    await _write(path.join(projectDir, "overrides", "claude", "agents", "ok.md"), "x");
    await fs.chmod(brokenAgents, 0o000);
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    try {
      // Act
      const result = await listOverridePlatforms(projectDir, vaultRoot);

      // Assert
      expect(result.map((p) => p.platform)).toEqual(["claude"]);
      expect(stderrSpy).toHaveBeenCalled();
    } finally {
      await fs.chmod(brokenAgents, 0o755);
      stderrSpy.mockRestore();
    }
  });
});
