/**
 * Unit tests for lib/telemetryStats.ts (Story C / REQ-20260831-S6, tab
 * Telemetría). Pure aggregation — no fs/network mocks needed.
 *
 * No test fixes a vault-real count (62/187/700/992) — every fixture below
 * is synthetic and small, per the story's I-11 constraint (rules/17 T9.1).
 */
import { describe, it, expect } from "vitest";
import type { Cycle, CycleRun } from "@kuraka-control/contracts";
import {
  computeTelemetryOverview,
  formatBudgetOkPercent,
  computePhaseBudgetBars,
} from "./telemetryStats.js";

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makeRun(overrides: Partial<CycleRun> = {}): CycleRun {
  return { phase: "1", agent: "backend-developer", ...overrides };
}

function makeCycle(overrides: Partial<Cycle> = {}): Cycle {
  return {
    req: "REQ-fixture",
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

// ── computeTelemetryOverview ──────────────────────────────────────────────────

describe("computeTelemetryOverview", () => {
  it("returns all-zero counts for an empty cycle list", () => {
    const result = computeTelemetryOverview([]);
    expect(result).toEqual({
      cyclesWithTelemetry: 0,
      totalCycles: 0,
      totalRuns: 0,
      totalTokens: 0,
      budgetOkCount: 0,
      budgetKnownCount: 0,
    });
  });

  it("excludes cycles with has_telemetry:false from cyclesWithTelemetry and totalRuns", () => {
    const cycles = [makeCycle({ has_telemetry: false, telemetry: null })];
    const result = computeTelemetryOverview(cycles);
    expect(result.cyclesWithTelemetry).toBe(0);
    expect(result.totalRuns).toBe(0);
    expect(result.totalCycles).toBe(1);
  });

  it("counts an ENMIENDA-2 cycle (telemetry non-null, runs: []) toward cyclesWithTelemetry with 0 runs", () => {
    const cycles = [
      makeCycle({ has_telemetry: true, telemetry: { runs: [] } }),
    ];
    const result = computeTelemetryOverview(cycles);
    expect(result.cyclesWithTelemetry).toBe(1);
    expect(result.totalRuns).toBe(0);
  });

  it("sums total_tokens only over runs that carry the field", () => {
    const cycles = [
      makeCycle({
        has_telemetry: true,
        telemetry: {
          runs: [makeRun({ total_tokens: 100 }), makeRun({ total_tokens: undefined }), makeRun({ total_tokens: 50 })],
        },
      }),
    ];
    const result = computeTelemetryOverview(cycles);
    expect(result.totalRuns).toBe(3);
    expect(result.totalTokens).toBe(150);
  });

  it("computes budgetOkCount and budgetKnownCount with the visible denominator, excluding runs without the field", () => {
    const cycles = [
      makeCycle({
        has_telemetry: true,
        telemetry: {
          runs: [
            makeRun({ budget_ok: true }),
            makeRun({ budget_ok: false }),
            makeRun({ budget_ok: undefined }),
          ],
        },
      }),
    ];
    const result = computeTelemetryOverview(cycles);
    expect(result.budgetKnownCount).toBe(2);
    expect(result.budgetOkCount).toBe(1);
  });
});

// ── formatBudgetOkPercent ──────────────────────────────────────────────────────

describe("formatBudgetOkPercent", () => {
  it("returns null when budgetKnownCount is 0 (never render a bare %)", () => {
    const overview = computeTelemetryOverview([]);
    expect(formatBudgetOkPercent(overview)).toBeNull();
  });

  it("rounds to the nearest integer percent over the known denominator", () => {
    const overview = {
      cyclesWithTelemetry: 1,
      totalCycles: 1,
      totalRuns: 3,
      totalTokens: 0,
      budgetOkCount: 2,
      budgetKnownCount: 3,
    };
    expect(formatBudgetOkPercent(overview)).toBe("67%");
  });
});

// ── computePhaseBudgetBars ─────────────────────────────────────────────────────

describe("computePhaseBudgetBars", () => {
  it("returns [] for an empty runs array (ENMIENDA-2 'Sin runs registrados')", () => {
    expect(computePhaseBudgetBars([])).toEqual([]);
  });

  it("groups runs by phase and sums total_tokens per phase", () => {
    const runs = [
      makeRun({ phase: "1", total_tokens: 100 }),
      makeRun({ phase: "1", total_tokens: 50 }),
      makeRun({ phase: "2", total_tokens: 200 }),
    ];
    const bars = computePhaseBudgetBars(runs);
    expect(bars).toHaveLength(2);
    expect(bars.find((b) => b.phase === "1")?.totalTokens).toBe(150);
    expect(bars.find((b) => b.phase === "2")?.totalTokens).toBe(200);
  });

  it("sorts numeric phases ascending, including a fractional phase like 5.5", () => {
    const runs = [
      makeRun({ phase: "6" }),
      makeRun({ phase: "1" }),
      makeRun({ phase: "5.5" }),
      makeRun({ phase: "2" }),
    ];
    const bars = computePhaseBudgetBars(runs);
    expect(bars.map((b) => b.phase)).toEqual(["1", "2", "5.5", "6"]);
  });

  it("sorts suffixed phases (4a, 5-fix) by their numeric prefix, interleaved with plain numeric and fractional phases", () => {
    const runs = [
      makeRun({ phase: "6.8" }),
      makeRun({ phase: "5-fix" }),
      makeRun({ phase: "3.9" }),
      makeRun({ phase: "4b" }),
      makeRun({ phase: "1" }),
      makeRun({ phase: "6.5" }),
      makeRun({ phase: "5.5" }),
      makeRun({ phase: "2.5" }),
      makeRun({ phase: "4a" }),
      makeRun({ phase: "3" }),
      makeRun({ phase: "6.7" }),
      makeRun({ phase: "5" }),
      makeRun({ phase: "2" }),
      makeRun({ phase: "6" }),
    ];
    const bars = computePhaseBudgetBars(runs);
    expect(bars.map((b) => b.phase)).toEqual([
      "1",
      "2",
      "2.5",
      "3",
      "3.9",
      "4a",
      "4b",
      "5",
      "5-fix",
      "5.5",
      "6",
      "6.5",
      "6.7",
      "6.8",
    ]);
  });

  it("counts a run without total_tokens as runsWithoutTokens, excluded from the bar height", () => {
    const runs = [makeRun({ phase: "3", total_tokens: 100 }), makeRun({ phase: "3" })];
    const bars = computePhaseBudgetBars(runs);
    expect(bars[0]!.totalTokens).toBe(100);
    expect(bars[0]!.runCount).toBe(2);
    expect(bars[0]!.runsWithoutTokens).toBe(1);
  });

  it("colors a phase neutral when no run in it reports budget_ok", () => {
    const runs = [makeRun({ phase: "4" }), makeRun({ phase: "4" })];
    expect(computePhaseBudgetBars(runs)[0]!.color).toBe("neutral");
  });

  it("colors a phase warning when at least one run reports budget_ok:false", () => {
    const runs = [makeRun({ phase: "4", budget_ok: true }), makeRun({ phase: "4", budget_ok: false })];
    expect(computePhaseBudgetBars(runs)[0]!.color).toBe("warning");
  });

  it("colors a phase ok when every reporting run is budget_ok:true", () => {
    const runs = [makeRun({ phase: "4", budget_ok: true }), makeRun({ phase: "4", budget_ok: true })];
    expect(computePhaseBudgetBars(runs)[0]!.color).toBe("ok");
  });
});
