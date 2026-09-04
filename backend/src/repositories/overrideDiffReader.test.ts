/**
 * Unit tests for the overrideDiffReader repository (Story D / REQ-20260903-S7b,
 * SCHEMA-FROZEN-REQ-20260903-S7b.md §4.2). Real temp dirs (no mocked fs) —
 * mirrors layerReader.test.ts's containment-test style, adapted to this
 * repository's own root (`<projectDir>/overrides/<platform>/`, not the
 * project layer) and its 3-sentinel contract (no `too_large`).
 *
 * Coverage: platform resolved from readdir dirents (never the raw request
 * value) · rel validation (empty/NUL/absolute/Windows-drive/`..`/unknown
 * category) · symlink escape → FORBIDDEN · happy path (divergent → hunks) ·
 * no_baseline / not_comparable never read the baseline TEXT (I-D3, spied).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import * as boundedRead from "./boundedRead.js";
import { readOverridePair } from "./overrideDiffReader.js";

let tempProjectDir: string;
let tempVaultRoot: string;

beforeEach(async () => {
  tempProjectDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diffreader-proj-"));
  tempVaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-diffreader-vault-"));
});

afterEach(async () => {
  await fs.rm(tempProjectDir, { recursive: true, force: true });
  await fs.rm(tempVaultRoot, { recursive: true, force: true });
  vi.restoreAllMocks();
});

/** Writes a UTF-8 file, creating parent dirs as needed. */
async function _write(absPath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, content, "utf-8");
}

async function _writeOverride(platform: string, relPath: string, content: string): Promise<void> {
  await _write(path.join(tempProjectDir, "overrides", platform, relPath), content);
}

async function _writeBaseline(relPath: string, content: string): Promise<void> {
  await _write(path.join(tempVaultRoot, relPath), content);
}

// ── rel validation (Step 1, before any fs touch) ─────────────────────────────

describe("readOverridePair — rel validation: empty rel → BAD_REQUEST", () => {
  it("should return BAD_REQUEST for an empty string rel", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "");

    expect(result).toBe("BAD_REQUEST");
  });
});

describe("readOverridePair — rel validation: NUL byte → FORBIDDEN", () => {
  it("should return FORBIDDEN when rel contains a NUL byte", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "agents/x.md\0evil");

    expect(result).toBe("FORBIDDEN");
  });
});

describe("readOverridePair — rel validation: absolute POSIX path → FORBIDDEN", () => {
  it("should return FORBIDDEN for an absolute rel", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "/etc/passwd");

    expect(result).toBe("FORBIDDEN");
  });
});

describe("readOverridePair — rel validation: Windows drive path → FORBIDDEN", () => {
  it("should return FORBIDDEN for a Windows drive-letter rel", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "C:\\Windows\\win.ini");

    expect(result).toBe("FORBIDDEN");
  });
});

describe("readOverridePair — rel validation: .. traversal → FORBIDDEN", () => {
  it("should return FORBIDDEN for a rel containing a parent-directory segment", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "agents/../../../etc/passwd");

    expect(result).toBe("FORBIDDEN");
  });
});

describe("readOverridePair — rel validation: unknown first segment → NOT_FOUND", () => {
  it("should return NOT_FOUND when the first path segment is not agents|skills|commands", async () => {
    await _write(path.join(tempProjectDir, "overrides", "claude", "unknown-category", "x.md"), "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "unknown-category/x.md");

    expect(result).toBe("NOT_FOUND");
  });
});

// ── platform resolution (dirent.name, never the raw request value) ──────────

describe("readOverridePair — platform resolution: unknown platform → NOT_FOUND", () => {
  it("should return NOT_FOUND when no dirent under overrides/ matches the requested platform", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "antigravity", "agents/x.md");

    expect(result).toBe("NOT_FOUND");
  });
});

describe("readOverridePair — platform resolution: case-sensitive exact dirent match", () => {
  it("should return NOT_FOUND for a platform value that only differs in case from the real dirent", async () => {
    await _writeOverride("claude", "agents/x.md", "content");

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "Claude", "agents/x.md");

    expect(result).toBe("NOT_FOUND");
  });
});

// ── symlink escape → FORBIDDEN (SEC4-equivalent for this root) ──────────────

describe("readOverridePair — symlink whose realpath escapes the platform store dir → FORBIDDEN", () => {
  it("should return FORBIDDEN when a symlink inside the platform dir points outside it", async () => {
    // Arrange
    const platformDir = path.join(tempProjectDir, "overrides", "claude", "agents");
    await fs.mkdir(platformDir, { recursive: true });
    const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), "diffreader-outside-"));
    const secretFile = path.join(outsideDir, "secret.txt");
    await fs.writeFile(secretFile, "must not be readable", "utf-8");
    await fs.symlink(secretFile, path.join(platformDir, "escape.md"));

    // Act
    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "agents/escape.md");

    // Assert
    expect(result).toBe("FORBIDDEN");

    // Cleanup
    await fs.rm(outsideDir, { recursive: true, force: true });
  });
});

// ── NOT_FOUND: valid + contained rel, but the file does not exist ───────────

describe("readOverridePair — valid contained rel, file absent → NOT_FOUND", () => {
  it("should return NOT_FOUND when the platform dir exists but the specific file does not", async () => {
    await fs.mkdir(path.join(tempProjectDir, "overrides", "claude"), { recursive: true });

    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "agents/nonexistent.md");

    expect(result).toBe("NOT_FOUND");
  });
});

// ── Happy path: divergent → hunks computed ───────────────────────────────────

describe("readOverridePair — happy path: divergent override computes hunks", () => {
  it("should return comparison:divergent with non-empty hunks when the override differs from its claude baseline", async () => {
    // Arrange
    await _writeOverride("claude", "agents/backend-developer.md", "override body\nline2\n");
    await _writeBaseline("agents/backend-developer.md", "vault body\nline2\n");

    // Act
    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "agents/backend-developer.md");

    // Assert
    expect(result).not.toBe("BAD_REQUEST");
    expect(result).not.toBe("FORBIDDEN");
    expect(result).not.toBe("NOT_FOUND");
    if (typeof result !== "object") throw new Error("unreachable");
    expect(result.comparison).toBe("divergent");
    expect(result.hunks.length).toBeGreaterThan(0);
    expect(result.empty).toBe(false);
    expect(result.platform).toBe("claude");
    expect(result.rel_path).toBe("agents/backend-developer.md");
    expect(result.baseline_rel_path).toBe("agents/backend-developer.md");
  });
});

// ── Calibration: the positive twin for the I-D3 negative below (F1 / R-CONTROL) ──
//
// The negative in the next block (`baselineCalls…toHaveLength(0)`) filters
// `spy.mock.calls` through a derived variable rather than asserting on the
// spy binding directly — the OLD orphan-negatives.py detector (regex only on
// `expect(<spyVar>).not.toHaveBeenCalled`) could not see this shape at all,
// so it never required a sibling that proves the spy fires. This test IS
// that sibling: same spy target (`boundedRead.readTextBounded`), same
// filter-by-first-arg shape, asserting `toHaveLength(1)` for a claude
// divergent pair (which the production code DOES read the baseline for).

describe("readOverridePair — calibration: claude divergent reads the baseline exactly once (I-D3 positive control)", () => {
  it("[calibration] claude divergent lee el baseline exactamente una vez", async () => {
    // Arrange
    await _writeOverride("claude", "agents/backend-developer.md", "override body\nline2\n");
    await _writeBaseline("agents/backend-developer.md", "vault body\nline2\n");
    const baselineAbs = path.join(tempVaultRoot, "agents", "backend-developer.md");
    const spy = vi.spyOn(boundedRead, "readTextBounded");

    // Act
    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "agents/backend-developer.md");

    // Assert
    if (typeof result !== "object") throw new Error("unreachable");
    expect(result.comparison).toBe("divergent");
    const baselineCalls = spy.mock.calls.filter((call) => call[0] === baselineAbs);
    expect(baselineCalls).toHaveLength(1);
  });
});

// ── I-D3: not_comparable NEVER reads the baseline TEXT ───────────────────────

describe("readOverridePair — not_comparable (non-claude platform) never reads the baseline text (I-D3)", () => {
  it("should call readTextBounded zero times for the baseline when platform is not claude", async () => {
    // Arrange — positive control for this exact spy-target + filter-by-arg
    // shape is the calibration test right above (`toHaveLength(1)`); here
    // the same shape must record zero baseline-path calls.
    await _writeOverride("antigravity", "agents/backend-developer.md", "rendered body\n");
    await _writeBaseline("agents/backend-developer.md", "vault body\n");
    const baselineAbs = path.join(tempVaultRoot, "agents", "backend-developer.md");
    const spy = vi.spyOn(boundedRead, "readTextBounded");

    // Act
    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "antigravity", "agents/backend-developer.md");

    // Assert
    if (typeof result !== "object") throw new Error("unreachable");
    expect(result.comparison).toBe("not_comparable");
    expect(result.hunks).toEqual([]);
    expect(result.empty).toBe(true);
    const baselineCalls = spy.mock.calls.filter((call) => call[0] === baselineAbs);
    expect(baselineCalls).toHaveLength(0);
  });
});

describe("readOverridePair — no_baseline (no mapping) never reads a baseline text", () => {
  it("should return comparison:no_baseline and hunks:[] when the override's rel_path does not map to a baseline", async () => {
    // Arrange — a skills/ nested file that is neither `<n>.md` nor `<n>/SKILL.md`
    await _writeOverride("claude", "skills/custom/README.md", "custom skill doc\n");

    // Act
    const result = await readOverridePair(tempProjectDir, tempVaultRoot, "claude", "skills/custom/README.md");

    // Assert
    if (typeof result !== "object") throw new Error("unreachable");
    expect(result.comparison).toBe("no_baseline");
    expect(result.hunks).toEqual([]);
    expect(result.empty).toBe(true);
    expect(result.baseline_rel_path).toBeNull();
  });
});
