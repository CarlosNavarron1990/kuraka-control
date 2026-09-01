import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ChangeEvent } from "react";
import type { Cycle } from "@kuraka-control/contracts";
import { fetchProjectCycles } from "../api/projectCycles.js";
import { MetricCard } from "./MetricCard.js";
import {
  computeTelemetryOverview,
  formatBudgetOkPercent,
  computePhaseBudgetBars,
  type PhaseBudgetBar,
} from "../lib/telemetryStats.js";

// ── TelemetryTabContent ───────────────────────────────────────────────────────
//
// Telemetría tab body (Story C / REQ-20260831-S6, the build-order S6 story:
// "parse *-telemetry.json, budget bars"). Shares the
// `["project-cycles", name]` query key with RetroTabContent AND sets
// `staleTime: Infinity` on it, so switching tabs (which unmounts/remounts
// this component in ProjectDetailShell) serves the other tab's cache
// instead of refetching the ~2.2 MB payload (code review fix, S6). No
// backend aggregation either way: all math happens in telemetryStats.ts,
// memoized here.

interface TelemetryTabContentProps {
  name: string;
  enabled?: boolean;
}

const BAR_COLOR: Record<PhaseBudgetBar["color"], string> = {
  neutral: "var(--border)",
  warning: "var(--accent)",
  ok: "var(--jade)",
};

// ── Panels ────────────────────────────────────────────────────────────────────

function CyclesEmptyPanel() {
  return (
    <div
      style={{
        padding: "48px 24px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-card, 10px)",
        textAlign: "center",
      }}
    >
      <p style={{ color: "var(--text)", fontSize: "14px", fontWeight: 600, margin: 0 }}>
        Este proyecto no tiene ciclos archivados
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "13px", margin: "6px 0 0", fontStyle: "italic" }}>
        This project has no archived cycles
      </p>
      <p style={{ color: "var(--text-3)", fontSize: "12px", marginTop: "10px" }}>
        Los ciclos se archivan al cerrar Phase 7 (<code>kuraka-backup.py</code>).
      </p>
    </div>
  );
}

function NoTelemetryPanel() {
  return (
    <div
      style={{
        padding: "48px 24px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-card, 10px)",
        textAlign: "center",
      }}
    >
      <p style={{ color: "var(--text)", fontSize: "14px", fontWeight: 600, margin: 0 }}>
        Ningún ciclo de este proyecto tiene telemetría
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "13px", margin: "6px 0 0", fontStyle: "italic" }}>
        No cycle in this project has telemetry
      </p>
    </div>
  );
}

function LoadingPanel() {
  return <p style={{ color: "var(--text-2)", fontSize: "14px" }}>Cargando telemetría…</p>;
}

function ErrorPanel({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Error inesperado";
  return (
    <div
      style={{
        padding: "16px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-card, 10px)",
      }}
    >
      <p style={{ color: "var(--accent)", fontSize: "13px", fontWeight: 600, margin: 0 }}>
        No se pudo cargar la telemetría
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "12px", marginTop: "4px" }}>{message}</p>
    </div>
  );
}

// ── Cycle selector ────────────────────────────────────────────────────────────

interface CycleSelectorProps {
  cycles: Cycle[];
  selectedReq: string;
  onChange: (req: string) => void;
}

function CycleSelector({ cycles, selectedReq, onChange }: CycleSelectorProps) {
  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    onChange(e.target.value);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <label htmlFor="telemetry-cycle-select" style={{ fontSize: "12px", color: "var(--text-3)" }}>
        Ciclo
      </label>
      <select
        id="telemetry-cycle-select"
        value={selectedReq}
        onChange={handleChange}
        style={{
          fontSize: "13px",
          padding: "6px 10px",
          borderRadius: "6px",
          border: "1px solid var(--border)",
          background: "var(--surface)",
          color: "var(--text)",
          maxWidth: "420px",
        }}
      >
        {cycles.map((cycle) => (
          <option key={cycle.req} value={cycle.req}>
            {cycle.req} ({cycle.archived_at ?? "—"})
          </option>
        ))}
      </select>
    </div>
  );
}

// ── Phase budget bars ─────────────────────────────────────────────────────────

function PhaseBarRow({ bar, maxTokens }: { bar: PhaseBudgetBar; maxTokens: number }) {
  const widthPct = maxTokens > 0 ? Math.max((bar.totalTokens / maxTokens) * 100, bar.totalTokens > 0 ? 2 : 0) : 0;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <span style={{ fontSize: "12px", color: "var(--text-2)", width: "48px", flexShrink: 0 }}>
        Fase {bar.phase}
      </span>
      <div style={{ flex: 1, background: "var(--surface-2)", borderRadius: "4px", height: "10px", overflow: "hidden" }}>
        <div
          style={{
            width: `${widthPct}%`,
            height: "100%",
            background: BAR_COLOR[bar.color],
            borderRadius: "4px",
          }}
        />
      </div>
      <span style={{ fontSize: "12px", color: "var(--text-3)", width: "170px", flexShrink: 0, textAlign: "right" }}>
        {bar.totalTokens.toLocaleString()} tok · {bar.runCount} runs
        {bar.runsWithoutTokens > 0 ? ` (${bar.runsWithoutTokens} sin tokens)` : ""}
      </span>
    </div>
  );
}

function PhaseBarChart({ bars }: { bars: PhaseBudgetBar[] }) {
  if (bars.length === 0) {
    return (
      <div style={{ padding: "16px 0" }}>
        <p style={{ color: "var(--text-2)", fontSize: "13px", margin: 0 }}>Sin runs registrados</p>
        <p style={{ color: "var(--text-3)", fontSize: "12px", margin: "2px 0 0", fontStyle: "italic" }}>
          No runs recorded
        </p>
      </div>
    );
  }

  const maxTokens = Math.max(...bars.map((b) => b.totalTokens), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "16px 0" }}>
      {bars.map((bar) => (
        <PhaseBarRow key={bar.phase} bar={bar} maxTokens={maxTokens} />
      ))}
    </div>
  );
}

// ── TelemetryTabContent ────────────────────────────────────────────────────────

export function TelemetryTabContent({ name, enabled = true }: TelemetryTabContentProps) {
  const [selectedReq, setSelectedReq] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["project-cycles", name],
    queryFn: () => fetchProjectCycles(name),
    enabled,
    staleTime: Infinity,
  });

  const cyclesWithTelemetry = useMemo(
    () => (data ? data.cycles.filter((c) => c.has_telemetry) : []),
    [data],
  );

  const overview = useMemo(
    () => (data ? computeTelemetryOverview(data.cycles) : null),
    [data],
  );

  const selectedCycle =
    cyclesWithTelemetry.find((c) => c.req === selectedReq) ?? cyclesWithTelemetry[0] ?? null;

  const phaseBars = useMemo(
    () => (selectedCycle?.telemetry ? computePhaseBudgetBars(selectedCycle.telemetry.runs) : []),
    [selectedCycle],
  );

  if (isLoading) return <LoadingPanel />;
  if (isError) return <ErrorPanel error={error} />;
  if (!data || overview === null) return null;
  if (data.empty) return <CyclesEmptyPanel />;
  if (cyclesWithTelemetry.length === 0) return <NoTelemetryPanel />;

  const pct = formatBudgetOkPercent(overview);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
      <div className="flex flex-wrap" style={{ gap: "12px" }}>
        <MetricCard
          label="Ciclos con telemetría"
          value={`${overview.cyclesWithTelemetry} / ${overview.totalCycles}`}
        />
        <MetricCard label="Runs" value={overview.totalRuns} />
        <MetricCard label="Tokens" value={overview.totalTokens.toLocaleString()} />
        <MetricCard
          label="Budget OK"
          value={pct ?? "Sin dato"}
          hint={pct !== null ? `${overview.budgetOkCount} de ${overview.budgetKnownCount} runs` : null}
        />
      </div>

      {selectedCycle && (
        <CycleSelector
          cycles={cyclesWithTelemetry}
          selectedReq={selectedCycle.req}
          onChange={setSelectedReq}
        />
      )}

      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-card, 10px)",
          padding: "16px 20px",
        }}
      >
        <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0, textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Tokens por fase
        </p>
        <PhaseBarChart bars={phaseBars} />
      </div>
    </div>
  );
}
