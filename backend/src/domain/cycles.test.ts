/**
 * Unit tests for domain/cycles.ts (Story A / REQ-20260831-S6 — pure curation).
 *
 * Covers the three parser failure modes from SCHEMA-FROZEN-REQ-20260831-S6.md §2
 * (empty → null, prose → string, invalid → caught upstream as null), the
 * ENMIENDA-1/2/3 amendments, and the sort invariant (I-10).
 */
import { describe, it, expect } from "vitest";
import {
  isRecord,
  curateMeta,
  curateRun,
  curateTelemetry,
  sortCycles,
  buildCycles,
  type RawCycleBundle,
} from "./cycles.js";
import type { Cycle } from "@kuraka-control/contracts";

// ---------------------------------------------------------------------------
// isRecord
// ---------------------------------------------------------------------------

describe("isRecord", () => {
  it("should return true for a plain object", () => {
    expect(isRecord({ a: 1 })).toBe(true);
  });

  it("should return false for null, arrays, strings, and numbers", () => {
    expect(isRecord(null)).toBe(false);
    expect(isRecord([1, 2])).toBe(false);
    expect(isRecord("texto")).toBe(false);
    expect(isRecord(3)).toBe(false);
    expect(isRecord(undefined)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// curateMeta
// ---------------------------------------------------------------------------

describe("curateMeta", () => {
  it("should curate all fields from a well-formed meta record", () => {
    // Arrange
    const raw = { archived_at: "2026-08-15", verdict: "HIGH", branch: "feature/x", suite_version: "1.1.0" };

    // Act
    const result = curateMeta(raw);

    // Assert
    expect(result).toEqual({ archived_at: "2026-08-15", verdict: "HIGH", branch: "feature/x", suite_version: "1.1.0" });
  });

  it("should default every field when the parser returned null (empty meta.yaml)", () => {
    // Act
    const result = curateMeta(null);

    // Assert
    expect(result).toEqual({ archived_at: null, verdict: "", branch: null, suite_version: null });
  });

  it("should default every field when the parser returned a bare string (flat prose)", () => {
    // Act
    const result = curateMeta("texto plano, no yaml estructurado");

    // Assert
    expect(result).toEqual({ archived_at: null, verdict: "", branch: null, suite_version: null });
  });

  it("should default archived_at/branch to null when not a string", () => {
    // Act
    const result = curateMeta({ archived_at: 20260815, branch: false });

    // Assert
    expect(result.archived_at).toBeNull();
    expect(result.branch).toBeNull();
  });

  it("should default verdict to empty string when not a string", () => {
    // Act
    const result = curateMeta({ verdict: null });

    // Assert
    expect(result.verdict).toBe("");
  });

  it("should coerce a numeric suite_version to a string", () => {
    // Act
    const result = curateMeta({ suite_version: 1.1 });

    // Assert
    expect(result.suite_version).toBe("1.1");
    expect(typeof result.suite_version).toBe("string");
  });

  it("should default suite_version to null when neither a string nor a number", () => {
    // Act
    const result = curateMeta({ suite_version: true });

    // Assert
    expect(result.suite_version).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// curateRun — [ENMIENDA-1] phase coercion
// ---------------------------------------------------------------------------

describe("curateRun", () => {
  it("should curate a well-formed run with all optional fields", () => {
    // Arrange
    const raw = {
      phase: "5",
      agent: "backend-developer",
      total_tokens: 253611,
      tool_uses: 141,
      duration_ms: 1000,
      budget_ok: false,
      produced: "S1",
      mode: "sequential",
      status: "ok",
    };

    // Act
    const result = curateRun(raw);

    // Assert
    expect(result).toEqual(raw);
  });

  it("should coerce a finite numeric phase to its string form [I-8]", () => {
    // Act
    const result = curateRun({ phase: 5.5, agent: "security-reviewer" });

    // Assert
    expect(result?.phase).toBe("5.5");
    expect(typeof result?.phase).toBe("string");
  });

  it("should coerce an integer numeric phase to its string form", () => {
    // Act
    const result = curateRun({ phase: 1, agent: "po-analyst" });

    // Assert
    expect(result?.phase).toBe("1");
  });

  it("should NOT coerce a non-string agent", () => {
    // Act
    const result = curateRun({ phase: 1, agent: 42 });

    // Assert
    expect(result).toBeNull();
  });

  it("should drop a run whose phase is missing/empty after coercion", () => {
    // Act
    expect(curateRun({ agent: "po-analyst" })).toBeNull();
    expect(curateRun({ phase: "", agent: "po-analyst" })).toBeNull();
    expect(curateRun({ phase: NaN, agent: "po-analyst" })).toBeNull();
  });

  it("should drop a run whose agent is missing/empty", () => {
    // Act
    expect(curateRun({ phase: "1" })).toBeNull();
    expect(curateRun({ phase: "1", agent: "" })).toBeNull();
  });

  it("should drop a run that is not an object (e.g. a bare string in the runs array)", () => {
    // Act / Assert
    expect(curateRun("not-a-run")).toBeNull();
    expect(curateRun(3)).toBeNull();
    expect(curateRun(null)).toBeNull();
    expect(curateRun(["nested", "array"])).toBeNull();
  });

  it("should ignore unknown extra keys without throwing", () => {
    // Act
    const result = curateRun({ phase: "1", agent: "x", some_unmapped_key: { deep: true } });

    // Assert
    expect(result).toEqual({ phase: "1", agent: "x" });
  });
});

// ---------------------------------------------------------------------------
// curateTelemetry — [ENMIENDA-2] runs default + non-record guard
// ---------------------------------------------------------------------------

describe("curateTelemetry", () => {
  it("should curate runs from a well-formed telemetry record", () => {
    // Act
    const result = curateTelemetry({
      req_name: "REQ-1",
      mode: "Normal",
      runs: [{ phase: "1", agent: "po-analyst" }, "garbage-entry"],
    });

    // Assert
    expect(result?.req_name).toBe("REQ-1");
    expect(result?.runs).toEqual([{ phase: "1", agent: "po-analyst" }]);
  });

  it("should default runs to [] and keep telemetry non-null when runs is absent [ENMIENDA-2]", () => {
    // Arrange — the alternate live shape: { req_name, invocations: [...] }, no `runs`
    const raw = { req_name: "REQ-20260814-DD1067-guaihome", invocations: [{ seq: 1 }] };

    // Act
    const result = curateTelemetry(raw);

    // Assert
    expect(result).not.toBeNull();
    expect(result?.runs).toEqual([]);
  });

  it("should default runs to [] when runs is present but not an array", () => {
    // Act
    const result = curateTelemetry({ runs: "not-an-array" });

    // Assert
    expect(result?.runs).toEqual([]);
  });

  it("should return null when the raw JSON parsed to a non-record [I-5]", () => {
    // Act / Assert
    expect(curateTelemetry(null)).toBeNull();
    expect(curateTelemetry("x")).toBeNull();
    expect(curateTelemetry(3)).toBeNull();
    expect(curateTelemetry([])).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// sortCycles — [I-10] desc archived_at, req tie-break, nulls last
// ---------------------------------------------------------------------------

function _makeCycle(overrides: Partial<Cycle> = {}): Cycle {
  return {
    req: "REQ-x",
    archived_at: "2026-08-01",
    verdict: "",
    has_telemetry: false,
    branch: null,
    suite_version: null,
    retro: null,
    telemetry: null,
    ...overrides,
  };
}

describe("sortCycles", () => {
  it("should sort by archived_at descending", () => {
    // Arrange
    const older = _makeCycle({ req: "REQ-a", archived_at: "2026-06-01" });
    const newer = _makeCycle({ req: "REQ-b", archived_at: "2026-08-01" });

    // Act
    const result = sortCycles([older, newer]);

    // Assert
    expect(result.map((c) => c.req)).toEqual(["REQ-b", "REQ-a"]);
  });

  it("should tie-break same-day cycles by req descending [I-10]", () => {
    // Arrange — same archived_at, different req
    const a = _makeCycle({ req: "REQ-alpha", archived_at: "2026-08-15" });
    const b = _makeCycle({ req: "REQ-beta", archived_at: "2026-08-15" });

    // Act
    const result = sortCycles([a, b]);

    // Assert — "REQ-beta" > "REQ-alpha" lexicographically → first
    expect(result.map((c) => c.req)).toEqual(["REQ-beta", "REQ-alpha"]);
  });

  it("should sort archived_at:null cycles to the end", () => {
    // Arrange
    const dated = _makeCycle({ req: "REQ-dated", archived_at: "2026-01-01" });
    const undated = _makeCycle({ req: "REQ-undated", archived_at: null });

    // Act
    const result = sortCycles([undated, dated]);

    // Assert
    expect(result.map((c) => c.req)).toEqual(["REQ-dated", "REQ-undated"]);
  });

  it("should tie-break two null-archived_at cycles by req descending", () => {
    // Arrange
    const a = _makeCycle({ req: "REQ-a", archived_at: null });
    const b = _makeCycle({ req: "REQ-z", archived_at: null });

    // Act
    const result = sortCycles([a, b]);

    // Assert
    expect(result.map((c) => c.req)).toEqual(["REQ-z", "REQ-a"]);
  });

  it("should not mutate the input array", () => {
    // Arrange
    const input = [_makeCycle({ req: "REQ-a", archived_at: "2026-01-01" }), _makeCycle({ req: "REQ-b", archived_at: "2026-08-01" })];
    const inputCopy = [...input];

    // Act
    sortCycles(input);

    // Assert
    expect(input).toEqual(inputCopy);
  });
});

// ---------------------------------------------------------------------------
// buildCycles — composition, [I-1] req from dirname, [I-9] has_telemetry derived
// ---------------------------------------------------------------------------

describe("buildCycles", () => {
  it("should use the bundle's dirname as req, NEVER meta.yaml's own req field [I-1]", () => {
    // Arrange — meta.yaml has a DIFFERENT req value than the dirname
    const bundles: RawCycleBundle[] = [
      { req: "REQ-from-dirname", metaRaw: { req: "REQ-from-meta-yaml-drifted" }, retro: null, telemetryRaw: null },
    ];

    // Act
    const result = buildCycles(bundles);

    // Assert
    expect(result[0]?.req).toBe("REQ-from-dirname");
  });

  it("should derive has_telemetry from telemetry presence, NEVER from meta.yaml's flag [ENMIENDA-3 / I-9]", () => {
    // Arrange — meta.yaml claims has_telemetry: true, but no telemetry file was read (telemetryRaw: null)
    const bundles: RawCycleBundle[] = [
      { req: "REQ-x", metaRaw: { has_telemetry: true }, retro: null, telemetryRaw: null },
    ];

    // Act
    const result = buildCycles(bundles);

    // Assert
    expect(result[0]?.has_telemetry).toBe(false);
  });

  it("should set has_telemetry true when a telemetry record was curated, ignoring a false meta flag", () => {
    // Arrange
    const bundles: RawCycleBundle[] = [
      { req: "REQ-x", metaRaw: { has_telemetry: false }, retro: null, telemetryRaw: { runs: [] } },
    ];

    // Act
    const result = buildCycles(bundles);

    // Assert
    expect(result[0]?.has_telemetry).toBe(true);
  });

  it("should return an already-sorted array (composition with sortCycles)", () => {
    // Arrange
    const bundles: RawCycleBundle[] = [
      { req: "REQ-old", metaRaw: { archived_at: "2026-01-01" }, retro: null, telemetryRaw: null },
      { req: "REQ-new", metaRaw: { archived_at: "2026-08-01" }, retro: null, telemetryRaw: null },
    ];

    // Act
    const result = buildCycles(bundles);

    // Assert
    expect(result.map((c) => c.req)).toEqual(["REQ-new", "REQ-old"]);
  });

  it("should return [] for an empty bundle list", () => {
    // Act / Assert
    expect(buildCycles([])).toEqual([]);
  });
});
