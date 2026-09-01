import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Cycle } from "@kuraka-control/contracts";
import { fetchProjectCycles } from "../api/projectCycles.js";
import { Badge } from "./Badge.js";

// ── RetroTabContent ────────────────────────────────────────────────────────────
//
// RETRO tab body (Story B / REQ-20260831-S6). Shares the
// `["project-cycles", name]` query key with TelemetryTabContent AND sets
// `staleTime: Infinity` on it — the tabs mount conditionally in
// ProjectDetailShell (unmount/remount on switch, not keep-mounted), so
// react-query's concurrent-fetch dedup alone does not cover it: without
// `staleTime`, react-query's zero-staleTime default refetches on every
// remount. `Infinity` is deliberate: this session's cycle history is
// immutable — it is only written by `kuraka-backup.py` at Phase 7 close,
// never while a project detail page is open (code review fix, S6).
//
// Row: `req` (monospace) · fecha · veredicto (primera línea, truncado CSS +
// `title`) · indicador de telemetría · rama. Disclosure accesible
// (aria-expanded/aria-controls) muestra el cuerpo completo del RETRO — ya
// viene en el payload, sin fetch adicional (SCHEMA-FROZEN §5).

interface RetroTabContentProps {
  name: string;
  enabled?: boolean;
}

function firstLine(text: string): string {
  const idx = text.indexOf("\n");
  return idx === -1 ? text : text.slice(0, idx);
}

// ── Telemetry presence dot ───────────────────────────────────────────────────

function TelemetryDot({ hasTelemetry }: { hasTelemetry: boolean }) {
  return (
    <span
      role="img"
      aria-label={hasTelemetry ? "con telemetría" : "sin telemetría"}
      title={hasTelemetry ? "Con telemetría" : "Sin telemetría"}
      style={{
        display: "inline-block",
        width: "8px",
        height: "8px",
        borderRadius: "50%",
        flexShrink: 0,
        background: hasTelemetry ? "var(--jade)" : "var(--border)",
      }}
    />
  );
}

// ── One cycle row + disclosure ───────────────────────────────────────────────

function CycleRow({ cycle }: { cycle: Cycle }) {
  const [open, setOpen] = useState(false);
  const panelId = `retro-panel-${cycle.req}`;
  const verdictLine = cycle.verdict === "" ? null : firstLine(cycle.verdict);

  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-card, 10px)",
        background: "var(--surface)",
        overflow: "hidden",
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        style={{
          width: "100%",
          display: "grid",
          gridTemplateColumns: "minmax(0, 2fr) 88px minmax(0, 3fr) auto 140px auto",
          alignItems: "center",
          gap: "16px",
          padding: "12px 16px",
          background: "none",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          color: "var(--text)",
        }}
      >
        <code
          title={cycle.req}
          style={{
            fontSize: "12px",
            color: "var(--text-2)",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {cycle.req}
        </code>
        <span style={{ fontSize: "12px", color: "var(--text-3)" }}>{cycle.archived_at ?? "—"}</span>
        <span
          title={cycle.verdict !== "" ? cycle.verdict : undefined}
          style={{
            fontSize: "13px",
            color: "var(--text-2)",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {verdictLine ?? <Badge variant="neutral">Sin veredicto</Badge>}
        </span>
        <TelemetryDot hasTelemetry={cycle.has_telemetry} />
        <span style={{ fontSize: "12px", color: "var(--text-3)", textAlign: "right" }}>
          {cycle.branch ?? "—"}
        </span>
        <span aria-hidden="true" style={{ color: "var(--text-3)", fontSize: "11px" }}>
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          style={{
            padding: "14px 16px 18px",
            borderTop: "1px solid var(--border)",
            background: "var(--surface-2)",
          }}
        >
          {cycle.retro !== null ? (
            <pre
              style={{
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                fontSize: "12px",
                lineHeight: 1.6,
                color: "var(--text-2)",
                margin: 0,
                fontFamily: "inherit",
              }}
            >
              {cycle.retro}
            </pre>
          ) : (
            <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0 }}>
              Sin cuerpo de RETRO disponible.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Empty / loading / error panels ───────────────────────────────────────────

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

function LoadingPanel() {
  return <p style={{ color: "var(--text-2)", fontSize: "14px" }}>Cargando ciclos…</p>;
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
        No se pudieron cargar los ciclos
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "12px", marginTop: "4px" }}>{message}</p>
    </div>
  );
}

// ── RetroTabContent ───────────────────────────────────────────────────────────

export function RetroTabContent({ name, enabled = true }: RetroTabContentProps) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["project-cycles", name],
    queryFn: () => fetchProjectCycles(name),
    enabled,
    staleTime: Infinity,
  });

  if (isLoading) return <LoadingPanel />;
  if (isError) return <ErrorPanel error={error} />;
  if (!data) return null;
  if (data.empty) return <CyclesEmptyPanel />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {data.cycles.map((cycle) => (
        <CycleRow key={cycle.req} cycle={cycle} />
      ))}
    </div>
  );
}
