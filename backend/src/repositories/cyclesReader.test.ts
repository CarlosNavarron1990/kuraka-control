/**
 * Unit tests for readRawCycles (repository layer, Story A / REQ-20260831-S6).
 *
 * Real temp dirs (node:fs/promises + node:os + node:path), mirroring
 * projectRegistry.test.ts / triageReader.test.ts. Covers:
 * - happy path: multiple cycles with meta/RETRO/telemetry all present
 * - cycles/ absent → []
 * - cycles/ is a file, not a dir (ENOTDIR) → []
 * - symlinked cycle dir skipped (I-2)
 * - malformed meta.yaml / broken telemetry JSON degrade to null but the
 *   cycle bundle still appears (I-6 — read at this layer, verified in full
 *   at the service level too)
 * - first-in-readdir-order selection for RETRO-*.md / *-telemetry.json
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readRawCycles } from "./cyclesReader.js";
import { MAX_READ_BYTES } from "./boundedRead.js";

let tempProjectDir: string;

beforeEach(async () => {
  tempProjectDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-cycles-reader-test-"));
});

afterEach(async () => {
  await fs.rm(tempProjectDir, { recursive: true, force: true });
});

/** Creates <tempProjectDir>/cycles/<req>/ and writes the given files into it. */
async function _makeCycleDir(req: string, files: Record<string, string>): Promise<void> {
  const cycleDir = path.join(tempProjectDir, "cycles", req);
  await fs.mkdir(cycleDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await fs.writeFile(path.join(cycleDir, name), content, "utf-8");
  }
}

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

describe("readRawCycles — happy path", () => {
  it("should return one bundle per cycle dir with all three files parsed", async () => {
    // Arrange
    await _makeCycleDir("REQ-1", {
      "meta.yaml": "archived_at: 2026-08-01\nverdict: HIGH\n",
      "RETRO-REQ-1.md": "# Retro body",
      "REQ-1-telemetry.json": JSON.stringify({ runs: [{ phase: "1", agent: "po-analyst" }] }),
    });
    await _makeCycleDir("REQ-2", {
      "meta.yaml": "archived_at: 2026-08-02\nverdict: \"\"\n",
    });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toHaveLength(2);
    const byReq = Object.fromEntries(result.map((b) => [b.req, b]));
    expect(byReq["REQ-1"]?.metaRaw).toEqual({ archived_at: "2026-08-01", verdict: "HIGH" });
    expect(byReq["REQ-1"]?.retro).toBe("# Retro body");
    expect(byReq["REQ-1"]?.telemetryRaw).toEqual({ runs: [{ phase: "1", agent: "po-analyst" }] });
    expect(byReq["REQ-2"]?.retro).toBeNull();
    expect(byReq["REQ-2"]?.telemetryRaw).toBeNull();
  });

  it("should use the dirname as req even when meta.yaml carries a different req field", async () => {
    // Arrange
    await _makeCycleDir("REQ-dirname", { "meta.yaml": "req: REQ-drifted-value\n" });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]?.req).toBe("REQ-dirname");
  });
});

// ---------------------------------------------------------------------------
// cycles/ absent / not-a-directory
// ---------------------------------------------------------------------------

describe("readRawCycles — cycles/ absent or not a directory", () => {
  it("should return [] when cycles/ does not exist", async () => {
    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toEqual([]);
  });

  it("should return [] when cycles is a FILE, not a directory (ENOTDIR)", async () => {
    // Arrange
    await fs.writeFile(path.join(tempProjectDir, "cycles"), "not a directory", "utf-8");

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Symlinks — I-2
// ---------------------------------------------------------------------------

describe("readRawCycles — symlinks", () => {
  it("should skip a symlinked cycle directory", async () => {
    // Arrange — a real cycle plus a symlink pointing at an external dir
    await _makeCycleDir("REQ-real", { "meta.yaml": "verdict: ok\n" });
    const externalTarget = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-cycles-external-"));
    await fs.symlink(externalTarget, path.join(tempProjectDir, "cycles", "REQ-symlinked"), "dir");

    try {
      // Act
      const result = await readRawCycles(tempProjectDir);

      // Assert
      expect(result.map((b) => b.req)).toEqual(["REQ-real"]);
    } finally {
      await fs.rm(externalTarget, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Per-cycle degradation — I-6 (read at this layer)
// ---------------------------------------------------------------------------

describe("readRawCycles — per-cycle degradation", () => {
  it("should degrade metaRaw to null on invalid YAML but still return the bundle", async () => {
    // Arrange — flow-sequence truncated mid-bracket: throws YAMLParseError
    await _makeCycleDir("REQ-corrupt", { "meta.yaml": "verdict: [unterminated flow\n" });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]?.req).toBe("REQ-corrupt");
    expect(result[0]?.metaRaw).toBeNull();
  });

  it("should degrade telemetryRaw to null on invalid JSON but still return the bundle", async () => {
    // Arrange
    await _makeCycleDir("REQ-badjson", { "REQ-badjson-telemetry.json": "{ not valid json" });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]?.telemetryRaw).toBeNull();
  });

  it("should let one corrupt cycle survive alongside two healthy siblings", async () => {
    // Arrange
    await _makeCycleDir("REQ-a", { "meta.yaml": "verdict: ok-a\n" });
    await _makeCycleDir("REQ-corrupt", { "meta.yaml": "verdict: [unterminated\n" });
    await _makeCycleDir("REQ-b", { "meta.yaml": "verdict: ok-b\n" });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert — all THREE cycles present; only the corrupt one degraded
    expect(result).toHaveLength(3);
    const byReq = Object.fromEntries(result.map((b) => [b.req, b]));
    expect(byReq["REQ-a"]?.metaRaw).toEqual({ verdict: "ok-a" });
    expect(byReq["REQ-corrupt"]?.metaRaw).toBeNull();
    expect(byReq["REQ-b"]?.metaRaw).toEqual({ verdict: "ok-b" });
  });
});

// ---------------------------------------------------------------------------
// Bounded read — SEC-3 (REQ-20260901-S7-B AC6)
// ---------------------------------------------------------------------------

describe("readRawCycles — RETRO exceeding MAX_READ_BYTES", () => {
  it("should degrade retro to null, write stderr, and leave the rest of the cycle intact", async () => {
    // Arrange
    await _makeCycleDir("REQ-huge-retro", {
      "meta.yaml": "verdict: ok\n",
      "RETRO-REQ-huge-retro.md": "x".repeat(MAX_READ_BYTES + 1),
      "REQ-huge-retro-telemetry.json": JSON.stringify({ runs: [] }),
    });
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]?.req).toBe("REQ-huge-retro");
    expect(result[0]?.retro).toBeNull();
    expect(result[0]?.metaRaw).toEqual({ verdict: "ok" });
    expect(result[0]?.telemetryRaw).toEqual({ runs: [] });
    expect(stderrSpy).toHaveBeenCalledWith(expect.stringContaining("[boundedRead] too large"));

    stderrSpy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// First-match selection
// ---------------------------------------------------------------------------

describe("readRawCycles — first-match file selection", () => {
  it("should pick exactly one RETRO-*.md when two are present, never both", async () => {
    // Arrange
    await _makeCycleDir("REQ-multi", {
      "RETRO-REQ-multi.md": "first retro body",
      "RETRO-REQ-multi-old.md": "second retro body",
    });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(["first retro body", "second retro body"]).toContain(result[0]?.retro);
  });

  it("should ignore non-matching files when selecting the telemetry file", async () => {
    // Arrange
    await _makeCycleDir("REQ-x", {
      "notes.txt": "irrelevant",
      "REQ-x-telemetry.json": JSON.stringify({ runs: [] }),
    });

    // Act
    const result = await readRawCycles(tempProjectDir);

    // Assert
    expect(result[0]?.telemetryRaw).toEqual({ runs: [] });
  });
});
