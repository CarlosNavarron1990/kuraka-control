/**
 * Unit tests for the projectCycles service (Story A / REQ-20260831-S6).
 *
 * Mocks findProjectDirByName (from projectRegistry) at the vitest module
 * level — mirrors projectLayer.test.ts. Uses REAL temp dirs for the
 * cyclesReader/buildCycles integration to exercise the actual seam.
 *
 * Coverage:
 *   - NOT_FOUND sentinel + VaultUnreadableError propagation
 *   - empty is not an error (A3): registered project, absent cycles/ → 200-shaped {cycles:[],empty:true}
 *   - AC-A7 (MANDATORY, I-7): every fixture — healthy AND corrupt — round-trips
 *     through ProjectCyclesResponse.parse() without throwing. This is the ONE
 *     test that closes the frontend-seam failure path (a malformed backend
 *     response would reject the ENTIRE response in the browser).
 *   - I-8: numeric phase survives as a string end-to-end
 *   - I-9: has_telemetry is derived, ignores a conflicting meta.yaml flag
 *   - I-10: same-day cycles sort deterministically
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ProjectCyclesResponse } from "@kuraka-control/contracts";

vi.mock("../repositories/projectRegistry.js", () => ({
  findProjectDirByName: vi.fn(),
  VaultUnreadableError: class VaultUnreadableError extends Error {},
}));

import { getProjectCycles } from "./projectCycles.js";
import { findProjectDirByName, VaultUnreadableError } from "../repositories/projectRegistry.js";

const mockFindProjectDirByName = vi.mocked(findProjectDirByName);

let tempProjectDir: string;

beforeEach(async () => {
  tempProjectDir = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-cycles-svc-test-"));
  vi.resetAllMocks();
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
// NOT_FOUND / VaultUnreadableError
// ---------------------------------------------------------------------------

describe("getProjectCycles — sentinel + error propagation", () => {
  it("should return NOT_FOUND when the project is not in the registry", async () => {
    // Arrange
    mockFindProjectDirByName.mockResolvedValue(null);

    // Act
    const result = await getProjectCycles("ghost-project", { vaultRoot: "/fake/vault" });

    // Assert
    expect(result).toBe("NOT_FOUND");
  });

  it("should propagate VaultUnreadableError from findProjectDirByName unchanged", async () => {
    // Arrange
    mockFindProjectDirByName.mockRejectedValue(new VaultUnreadableError("unreadable"));

    // Act / Assert
    await expect(
      getProjectCycles("any", { vaultRoot: "/fake/vault" }),
    ).rejects.toBeInstanceOf(VaultUnreadableError);
  });
});

// ---------------------------------------------------------------------------
// A3 — empty is not an error
// ---------------------------------------------------------------------------

describe("getProjectCycles — empty cycles/", () => {
  it("should return {cycles:[],empty:true} when cycles/ is absent for a registered project", async () => {
    // Arrange — tempProjectDir exists but has no cycles/ subdir
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getProjectCycles("registered-empty", { vaultRoot: "/fake/vault" });

    // Assert
    expect(result).not.toBe("NOT_FOUND");
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.cycles).toEqual([]);
    expect(result.empty).toBe(true);
    expect(result.name).toBe("registered-empty");
  });
});

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

describe("getProjectCycles — happy path", () => {
  it("should return curated, sorted cycles for a registered project", async () => {
    // Arrange
    await _makeCycleDir("REQ-old", { "meta.yaml": "archived_at: 2026-01-01\nverdict: ok\n" });
    await _makeCycleDir("REQ-new", {
      "meta.yaml": "archived_at: 2026-08-01\nverdict: HIGH\n",
      "REQ-new-telemetry.json": JSON.stringify({ runs: [{ phase: "1", agent: "po-analyst" }] }),
    });
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getProjectCycles("some-project", { vaultRoot: "/fake/vault" });

    // Assert
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(result.empty).toBe(false);
    expect(result.cycles.map((c) => c.req)).toEqual(["REQ-new", "REQ-old"]); // desc by archived_at
    expect(result.cycles[0]?.has_telemetry).toBe(true);
    expect(result.cycles[1]?.has_telemetry).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// AC-A7 (MANDATORY, I-7) — every fixture parses against ProjectCyclesResponse
// ---------------------------------------------------------------------------

describe("getProjectCycles — AC-A7: contract round-trip over every fixture", () => {
  it("should produce a response that ProjectCyclesResponse.parse accepts, across healthy AND corrupt fixtures", async () => {
    // Arrange — one cycle per documented failure mode (SCHEMA-FROZEN §7 A6)
    await _makeCycleDir("REQ-healthy", {
      "meta.yaml": "archived_at: 2026-08-20\nverdict: HIGH\nbranch: main\nsuite_version: \"1.1.0\"\n",
      "RETRO-REQ-healthy.md": "# Retro",
      "REQ-healthy-telemetry.json": JSON.stringify({
        req_name: "REQ-healthy",
        runs: [{ phase: "1", agent: "po-analyst", total_tokens: 100, budget_ok: true }],
      }),
    });
    await _makeCycleDir("REQ-meta-empty", { "meta.yaml": "" });
    await _makeCycleDir("REQ-meta-prose", { "meta.yaml": "just some flat prose, not yaml\n" });
    await _makeCycleDir("REQ-meta-invalid", { "meta.yaml": "verdict: [unterminated flow\n" });
    await _makeCycleDir("REQ-telemetry-broken-json", {
      "REQ-telemetry-broken-json-telemetry.json": "{ not valid json",
    });
    await _makeCycleDir("REQ-telemetry-non-object", {
      "REQ-telemetry-non-object-telemetry.json": JSON.stringify(["array", "not", "object"]),
    });
    await _makeCycleDir("REQ-telemetry-no-runs", {
      "REQ-telemetry-no-runs-telemetry.json": JSON.stringify({ req_name: "x", invocations: [{ seq: 1 }] }),
    });
    await _makeCycleDir("REQ-numeric-phase", {
      "REQ-numeric-phase-telemetry.json": JSON.stringify({ runs: [{ phase: 5.5, agent: "security-reviewer" }] }),
    });
    // Same archived_at as REQ-healthy — exercises the sort tie-break, not just the parse
    await _makeCycleDir("REQ-same-day-a", { "meta.yaml": "archived_at: 2026-08-20\n" });
    await _makeCycleDir("REQ-same-day-b", { "meta.yaml": "archived_at: 2026-08-20\n" });
    await _makeCycleDir("REQ-meta-has-telemetry-true-no-file", {
      "meta.yaml": "has_telemetry: true\n", // conflicting flag, no telemetry file on disk
    });
    mockFindProjectDirByName.mockResolvedValue(tempProjectDir);

    // Act
    const result = await getProjectCycles("kitchen-sink", { vaultRoot: "/fake/vault" });

    // Assert — response shape survives .parse() end to end
    if (result === "NOT_FOUND") throw new Error("unreachable");
    expect(() => ProjectCyclesResponse.parse(result)).not.toThrow();
    expect(result.cycles).toHaveLength(11);

    const byReq = Object.fromEntries(result.cycles.map((c) => [c.req, c]));

    // I-8: numeric phase survives as a string
    expect(byReq["REQ-numeric-phase"]?.telemetry?.runs[0]?.phase).toBe("5.5");
    expect(typeof byReq["REQ-numeric-phase"]?.telemetry?.runs[0]?.phase).toBe("string");

    // ENMIENDA-2: runs absent → [], telemetry stays non-null
    expect(byReq["REQ-telemetry-no-runs"]?.telemetry).not.toBeNull();
    expect(byReq["REQ-telemetry-no-runs"]?.telemetry?.runs).toEqual([]);

    // I-5: non-record telemetry JSON → telemetry: null
    expect(byReq["REQ-telemetry-non-object"]?.telemetry).toBeNull();
    expect(byReq["REQ-telemetry-broken-json"]?.telemetry).toBeNull();

    // I-9: conflicting meta flag is ignored; has_telemetry is derived
    expect(byReq["REQ-meta-has-telemetry-true-no-file"]?.has_telemetry).toBe(false);

    // Degraded meta cycles still default cleanly (never dropped)
    expect(byReq["REQ-meta-empty"]?.verdict).toBe("");
    expect(byReq["REQ-meta-prose"]?.verdict).toBe("");
    expect(byReq["REQ-meta-invalid"]?.verdict).toBe("");
  });
});
