/**
 * telemetryStats — pure aggregation over an already-fetched `Cycle[]`
 * (Story C / REQ-20260831-S6, tab Telemetría).
 *
 * No fs/network — the consumer (TelemetryTabContent) fetches via the shared
 * `["project-cycles", name]` query (staleTime: Infinity, so a tab-switch
 * remount reuses the cache instead of refetching) and memoizes these calls
 * with `useMemo`. 700 runs aggregate in submillisecond time on this shape,
 * so the aggregation deliberately stays in the frontend — the backend
 * performs a single read and no aggregation.
 *
 * Every count here carries its own denominator explicitly (no field is
 * assumed present on every run — SCHEMA-FROZEN §5 "% budget_ok").
 */
import type { Cycle, CycleRun } from "@kuraka-control/contracts";

// ── Overview strip (MetricCard row) ──────────────────────────────────────────

export interface TelemetryOverview {
  /** Cycles where `has_telemetry === true` — includes ENMIENDA-2 cycles
   *  whose telemetry file exists but carries `runs: []`. */
  cyclesWithTelemetry: number;
  totalCycles: number;
  /** Sum of `telemetry.runs.length` across cycles with telemetry. */
  totalRuns: number;
  /** Sum of `total_tokens` over runs that carry the field (990/992 live). */
  totalTokens: number;
  /** Runs where `budget_ok === true`. */
  budgetOkCount: number;
  /** Runs where `budget_ok` is present at all — the % denominator. */
  budgetKnownCount: number;
}

export function computeTelemetryOverview(cycles: Cycle[]): TelemetryOverview {
  let cyclesWithTelemetry = 0;
  let totalRuns = 0;
  let totalTokens = 0;
  let budgetOkCount = 0;
  let budgetKnownCount = 0;

  for (const cycle of cycles) {
    if (!cycle.has_telemetry || cycle.telemetry === null) continue;
    cyclesWithTelemetry += 1;

    for (const run of cycle.telemetry.runs) {
      totalRuns += 1;
      if (typeof run.total_tokens === "number") totalTokens += run.total_tokens;
      if (typeof run.budget_ok === "boolean") {
        budgetKnownCount += 1;
        if (run.budget_ok) budgetOkCount += 1;
      }
    }
  }

  return {
    cyclesWithTelemetry,
    totalCycles: cycles.length,
    totalRuns,
    totalTokens,
    budgetOkCount,
    budgetKnownCount,
  };
}

/** Formats the visible-denominator % string, or null when nothing reports
 *  `budget_ok` (SCHEMA-FROZEN §5 — never render a bare %, always "N% de M runs"). */
export function formatBudgetOkPercent(overview: TelemetryOverview): string | null {
  if (overview.budgetKnownCount === 0) return null;
  const pct = Math.round((overview.budgetOkCount / overview.budgetKnownCount) * 100);
  return `${pct}%`;
}

// ── Per-cycle phase budget bars ──────────────────────────────────────────────

export type PhaseBarColor = "neutral" | "warning" | "ok";

export interface PhaseBudgetBar {
  phase: string;
  totalTokens: number;
  runCount: number;
  /** Runs in this phase that carry no `total_tokens` — excluded from the bar
   *  height but counted (SCHEMA-FROZEN §5 "N runs sin tokens"). */
  runsWithoutTokens: number;
  /** neutral: no run in the phase reports budget_ok.
   *  warning: at least one run reports budget_ok === false.
   *  ok: every reporting run is budget_ok === true. */
  color: PhaseBarColor;
}

/** Numeric phases sort by their LEADING numeric prefix (including
 *  fractional, e.g. "5.5"), so a suffixed label like "4a" or "5-fix" sorts
 *  next to its base phase instead of falling out of numeric order. A phase
 *  with no numeric prefix (e.g. "cleanup") sorts after all numeric ones.
 *  Ties on the prefix (e.g. "5" vs "5-fix") break via `localeCompare` in
 *  the caller — "5" sorts before "5-fix" because it is its string prefix. */
function phaseSortKey(phase: string): number {
  const match = /^\d+(\.\d+)?/.exec(phase);
  return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
}

function summarizePhaseRuns(runs: CycleRun[]): Omit<PhaseBudgetBar, "phase"> {
  let totalTokens = 0;
  let runsWithoutTokens = 0;
  let sawKnownBudget = false;
  let sawFailedBudget = false;

  for (const run of runs) {
    if (typeof run.total_tokens === "number") totalTokens += run.total_tokens;
    else runsWithoutTokens += 1;

    if (typeof run.budget_ok === "boolean") {
      sawKnownBudget = true;
      if (!run.budget_ok) sawFailedBudget = true;
    }
  }

  const color: PhaseBarColor = !sawKnownBudget ? "neutral" : sawFailedBudget ? "warning" : "ok";
  return { totalTokens, runCount: runs.length, runsWithoutTokens, color };
}

/** Groups the selected cycle's runs by `phase` and sorts them for the bar
 *  chart. Pure — a `[]` input (ENMIENDA-2's "Sin runs registrados" case)
 *  yields `[]`. */
export function computePhaseBudgetBars(runs: CycleRun[]): PhaseBudgetBar[] {
  const byPhase = new Map<string, CycleRun[]>();
  for (const run of runs) {
    const bucket = byPhase.get(run.phase);
    if (bucket) bucket.push(run);
    else byPhase.set(run.phase, [run]);
  }

  const bars: PhaseBudgetBar[] = [];
  for (const [phase, phaseRuns] of byPhase) {
    bars.push({ phase, ...summarizePhaseRuns(phaseRuns) });
  }

  return bars.sort(
    (a, b) => phaseSortKey(a.phase) - phaseSortKey(b.phase) || a.phase.localeCompare(b.phase),
  );
}
