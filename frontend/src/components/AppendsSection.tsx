import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type {
  AgentAppend,
  AppendRef,
  AppendRefResolution,
  ProjectAppendsResponse,
  RegistryPathCheck,
} from "@kuraka-control/contracts";
import { fetchProjectAppends } from "../api/projectAppends.js";
import { fetchRegistryPathCheck } from "../api/projectRegistryPath.js";
import { Badge, BadgeVariant } from "./Badge.js";
import { GovernanceBadge } from "./GovernanceBadge.js";
import { GovernanceDot } from "./GovernanceDot.js";
import { LayerPreview } from "./LayerPreview.js";

// ── AppendsSection ───────────────────────────────────────────────────────────
//
// Jade half of the Agentes tab (Story A / REQ-20260903-S7b,
// SCHEMA-FROZEN-REQ-20260903-S7b.md §1 D1/D2/D3, §6): read-only listing of
// additive prompt fragments (`.claude/project/agents/<agent>.append.md`) and
// the cycle references they cite — resolved against the vault store's
// archived `cycles/`, never asserted as causal (I-A7). Lazy
// `useQuery(["project-appends", name], staleTime: Infinity)`, mounted
// before the gold OverridesSection (AgentsTabContent.tsx). A body is fetched
// on demand via `LayerPreview` + `/layer/file` when a row's `<details>`
// opens (D1, I-A6) — this section never carries a `content` field. Zero
// action controls (adr-007, I-A9): this view informs, it never applies.

interface ResolutionDisplay {
  variant: BadgeVariant;
  buildTitle: (ref: AppendRef) => string;
  buildTitleEn: (ref: AppendRef) => string;
}

/** RESOLUTION_DISPLAY_MAP — module-level owner (LL-009) of the ref-resolution
 *  → display mapping, texts verbatim from SCHEMA-FROZEN §6. Never asserts
 *  causality (I-A7): "cita", never "causado por". */
export const RESOLUTION_DISPLAY_MAP: Record<AppendRefResolution, ResolutionDisplay> = {
  resolved: {
    variant: "jade",
    buildTitle: (ref) => `cita el ciclo ${ref.cycle ?? "?"} (archivado)`,
    buildTitleEn: (ref) => `cites archived cycle ${ref.cycle ?? "?"}`,
  },
  ambiguous: {
    variant: "accent",
    buildTitle: () => "cita un prefijo que coincide con varios ciclos archivados",
    buildTitleEn: () => "prefix matches several archived cycles",
  },
  unresolved: {
    variant: "muted",
    buildTitle: () => "sin ciclo archivado con este nombre",
    buildTitleEn: () => "no archived cycle with this name",
  },
  not_applicable: {
    variant: "neutral",
    buildTitle: () => "lección del proyecto",
    buildTitleEn: () => "project lesson",
  },
};

const STATE_TEXT: Record<"path_missing" | "no_agents_dir" | "unverified", { es: string; en: string }> = {
  path_missing: {
    es: "La ruta registrada no existe en disco",
    en: "The registered path does not exist on disk",
  },
  no_agents_dir: {
    es: "Este proyecto no tiene ajustes de agente",
    en: "This project has no agent adjustments",
  },
  unverified: {
    es: "Ruta sin verificar (no absoluta o sin permiso)",
    en: "Path unverified (not absolute or permission denied)",
  },
};

function buildBranchNoteEs(check: RegistryPathCheck): string {
  return `+ copia en rama ${check.head_branch ?? "?"} — los ajustes mostrados son los de esa copia`;
}

function buildBranchNoteEn(check: RegistryPathCheck): string {
  return `+ copy on branch ${check.head_branch ?? "?"} — adjustments shown are that copy's`;
}

// ── One reference chip ───────────────────────────────────────────────────────

function RefChip({ appendRef }: { appendRef: AppendRef }) {
  const display = RESOLUTION_DISPLAY_MAP[appendRef.resolution];
  return (
    <span title={`${display.buildTitle(appendRef)} · ${display.buildTitleEn(appendRef)}`}>
      <Badge variant={display.variant}>{appendRef.ref}</Badge>
    </span>
  );
}

// ── One append row ───────────────────────────────────────────────────────────

function RowSummary({ entry }: { entry: AgentAppend }) {
  return (
    <summary
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0,1.4fr) auto minmax(0,2.2fr) auto",
        alignItems: "center",
        gap: "12px",
        cursor: "pointer",
        padding: "8px 10px",
        borderRadius: "6px",
        background: "var(--surface-2)",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
        <GovernanceDot governance="project" size="sm" />
        <code style={{ fontSize: "12px", color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis" }}>
          {entry.agent}
        </code>
      </span>
      <span style={{ fontSize: "12px", color: "var(--text-3)" }}>
        {entry.lines === null ? "—" : `${entry.lines} líneas`}
      </span>
      <span style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
        {entry.refs.map((r) => (
          <RefChip key={r.ref} appendRef={r} />
        ))}
      </span>
      <span style={{ display: "flex", gap: "6px" }}>
        {!entry.framework_agent_exists && (
          <span title="el framework no tiene este agente · the framework has no such agent">
            <Badge variant="warning">el framework no tiene este agente</Badge>
          </span>
        )}
        {!entry.readable && (
          <span title="ilegible · unreadable">
            <Badge variant="warning">ilegible</Badge>
          </span>
        )}
      </span>
    </summary>
  );
}

function AppendRow({ entry, name }: { entry: AgentAppend; name: string }) {
  const [open, setOpen] = useState(false);

  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <RowSummary entry={entry} />
      <div style={{ padding: "10px 12px 4px 34px", display: "flex", flexDirection: "column", gap: "10px" }}>
        {entry.headings.length > 0 && (
          <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12px", color: "var(--text-2)" }}>
            {entry.headings.map((h, i) => (
              <li key={`${i}-${h}`}>{h}</li>
            ))}
          </ul>
        )}
        {open && <LayerPreview name={name} selectedRel={entry.rel_path} />}
      </div>
    </details>
  );
}

// ── Header / state / loading / error panels ──────────────────────────────────

function SectionHeader({
  registeredPath,
  registryPath,
}: {
  registeredPath: string;
  registryPath: RegistryPathCheck | null;
}) {
  const branchDiffers = registryPath?.status === "branch_differs";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <GovernanceBadge governance="project" label="jade" />
      <p style={{ fontSize: "13px", color: "var(--text-2)", margin: 0 }}>
        Ajustes del proyecto (jade): fragmentos aditivos al prompt — el agente sigue recibiendo mejoras del framework
      </p>
      <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0, fontStyle: "italic" }}>
        Project adjustments (jade): additive prompt fragments — the agent keeps receiving framework updates
      </p>
      <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0 }}>
        Leído de <code>{registeredPath}</code>
        {branchDiffers && registryPath && ` — ${buildBranchNoteEs(registryPath)}`}
      </p>
      {branchDiffers && registryPath && (
        <p style={{ fontSize: "11px", color: "var(--text-3)", margin: 0, fontStyle: "italic" }}>
          Read from {registeredPath} — {buildBranchNoteEn(registryPath)}
        </p>
      )}
    </div>
  );
}

function StatePanel({ text }: { text: { es: string; en: string } }) {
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
      <p style={{ color: "var(--text)", fontSize: "14px", fontWeight: 600, margin: 0 }}>{text.es}</p>
      <p style={{ color: "var(--text-2)", fontSize: "13px", margin: "6px 0 0", fontStyle: "italic" }}>{text.en}</p>
    </div>
  );
}

function TruncatedAppendsNotice() {
  return (
    <p style={{ fontSize: "12px", color: "var(--warning)", margin: 0 }}>
      Listado incompleto: se omitieron ficheros (cap 200)
      <span style={{ color: "var(--text-3)", fontStyle: "italic" }}> · Incomplete list: files omitted (cap 200)</span>
    </p>
  );
}

function LoadingPanel() {
  return <p style={{ color: "var(--text-2)", fontSize: "14px" }}>Cargando ajustes…</p>;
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
        No se pudieron cargar los ajustes
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "12px", marginTop: "4px" }}>{message}</p>
    </div>
  );
}

// ── Body dispatch by state ────────────────────────────────────────────────────

function SectionBody({ data, name }: { data: ProjectAppendsResponse; name: string }) {
  if (data.state === "path_missing") return <StatePanel text={STATE_TEXT.path_missing} />;
  if (data.state === "unverified") return <StatePanel text={STATE_TEXT.unverified} />;
  if (data.state === "no_agents_dir" || data.empty) return <StatePanel text={STATE_TEXT.no_agents_dir} />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {data.truncated && <TruncatedAppendsNotice />}
      {data.entries.map((entry) => (
        <AppendRow key={entry.agent} entry={entry} name={name} />
      ))}
    </div>
  );
}

// ── AppendsSection ────────────────────────────────────────────────────────────

interface AppendsSectionProps {
  name: string;
  enabled?: boolean;
}

export function AppendsSection({ name, enabled = true }: AppendsSectionProps) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["project-appends", name],
    queryFn: () => fetchProjectAppends(name),
    enabled,
    staleTime: Infinity,
  });

  // Shared cache with DetailHeader's ["registry-path", name] query
  // (SCHEMA-FROZEN §1 D3/ENMIENDA-A2, AC12) — same key + staleTime:
  // Infinity means this mount reads the cache rather than firing a second
  // fetch once DetailHeader has already resolved it.
  const { data: registryPath } = useQuery({
    queryKey: ["registry-path", name],
    queryFn: () => fetchRegistryPathCheck(name),
    enabled,
    staleTime: Infinity,
  });

  if (isLoading) return <LoadingPanel />;
  if (isError) return <ErrorPanel error={error} />;
  if (!data) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionHeader registeredPath={data.registered_path} registryPath={registryPath ?? null} />
      <SectionBody data={data} name={name} />
    </div>
  );
}
