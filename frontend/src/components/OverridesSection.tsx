import { useQuery } from "@tanstack/react-query";
import type { OverrideCategory, OverrideComparison, OverrideEntry, OverridePlatform } from "@kuraka-control/contracts";
import { fetchProjectOverrides } from "../api/projectOverrides.js";
import { Badge, BadgeVariant } from "./Badge.js";
import { GovernanceBadge } from "./GovernanceBadge.js";
import { DivergentOverrideRow } from "./DivergentOverrideRow.js";
import { daysSince, isStaleSnapshot, groupByCategory, formatLinesDelta } from "../lib/overrideStats.js";

// ── OverridesSection ────────────────────────────────────────────────────────────
//
// Gold half of the Agentes tab (Story A / REQ-20260901-S7, extracted from
// `AgentsTabContent.tsx` per SCHEMA-FROZEN-REQ-20260903-S7b.md §5
// ENMIENDA-F1 — a pure move, no behavior change): read-only listing of GOLD
// overrides — whole-file copies of framework agents/skills/commands stored
// per platform in `<vault>/projects/<slug>/overrides/`, each compared
// against its CURRENT vault baseline. Lazy `useQuery(["project-overrides",
// name], staleTime: Infinity)` — same pattern as LayerTabContent /
// RetroTabContent / TelemetryTabContent: mounted only while the tab is
// active (ProjectDetailShell). Zero action controls (adr-007, I-A5): this
// view informs, it never applies.

interface ComparisonDisplay {
  variant: BadgeVariant;
  label: string;
  labelEn: string;
}

/** COMPARISON_DISPLAY_MAP — module-level owner (LL-009) of the comparison
 *  state → display mapping, texts verbatim from SCHEMA-FROZEN §6. */
export const COMPARISON_DISPLAY_MAP: Record<OverrideComparison, ComparisonDisplay> = {
  identical: {
    variant: "jade",
    label: "idéntico al baseline actual — override redundante",
    labelEn: "identical to current baseline — redundant",
  },
  divergent: {
    variant: "accent",
    label: "diverge del baseline actual",
    labelEn: "differs from current baseline",
  },
  no_baseline: {
    variant: "muted",
    label: "sin baseline (custom)",
    labelEn: "no baseline (custom)",
  },
  not_comparable: {
    variant: "neutral",
    label: "no comparable (render de plataforma)",
    labelEn: "not comparable (platform render)",
  },
  unreadable: {
    variant: "warning",
    label: "ilegible (no se pudo comparar)",
    labelEn: "unreadable (could not compare)",
  },
};

const CATEGORY_LABEL_ES: Record<OverrideCategory, string> = {
  agents: "Agentes",
  skills: "Skills",
  commands: "Comandos",
};

// ── One override row ─────────────────────────────────────────────────────────

export function OverrideRow({ entry }: { entry: OverrideEntry }) {
  const display = COMPARISON_DISPLAY_MAP[entry.comparison];
  const delta = formatLinesDelta(entry.lines, entry.baseline_lines);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0,2fr) auto minmax(0,2.4fr) minmax(70px,auto) auto",
        alignItems: "center",
        gap: "12px",
        padding: "8px 10px",
        borderRadius: "6px",
        background: "var(--surface-2)",
      }}
    >
      <code
        title={entry.rel_path}
        style={{ fontSize: "12px", color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
      >
        {entry.name}
      </code>
      <Badge variant="neutral">{CATEGORY_LABEL_ES[entry.category]}</Badge>
      <span title={display.labelEn}>
        <Badge variant={display.variant}>{display.label}</Badge>
      </span>
      <span style={{ fontSize: "12px", color: "var(--text-3)", textAlign: "right" }}>{delta ?? ""}</span>
      <code style={{ fontSize: "11px", color: "var(--text-3)" }}>{entry.hash ?? "—"}</code>
    </div>
  );
}

// ── One category disclosure ──────────────────────────────────────────────────

interface CategoryDisclosureProps {
  name: string;
  platform: string;
  category: OverrideCategory;
  entries: OverrideEntry[];
}

function CategoryDisclosure({ name, platform, category, entries }: CategoryDisclosureProps) {
  const label = CATEGORY_LABEL_ES[category];

  return (
    <details open>
      <summary
        aria-label={`${label}: ${entries.length} ficheros`}
        style={{ cursor: "pointer", fontSize: "13px", fontWeight: 600, color: "var(--text-2)", padding: "4px 0" }}
      >
        {label} ({entries.length})
      </summary>
      <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "6px" }}>
        {entries.map((entry) =>
          entry.comparison === "divergent" ? (
            <DivergentOverrideRow key={`${entry.category}/${entry.rel_path}`} name={name} platform={platform} entry={entry} />
          ) : (
            <OverrideRow key={`${entry.category}/${entry.rel_path}`} entry={entry} />
          ),
        )}
      </div>
    </details>
  );
}

// ── One platform section ─────────────────────────────────────────────────────

function PlatformHeader({ platform, snapshot }: { platform: string; snapshot: string | null }) {
  const meta =
    snapshot === null
      ? "sin fecha de snapshot"
      : `snapshot ${snapshot} · capturado hace ${daysSince(snapshot)} día${daysSince(snapshot) === 1 ? "" : "s"}`;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
      <h3 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", margin: 0 }}>
        Plataforma: {platform}
      </h3>
      <span style={{ fontSize: "12px", color: "var(--text-3)" }}>{meta}</span>
      {isStaleSnapshot(snapshot) && <Badge variant="warning">snapshot antiguo (más de 14 días)</Badge>}
    </div>
  );
}

function TruncatedNotice() {
  return (
    <p style={{ fontSize: "12px", color: "var(--warning)", margin: 0 }}>
      Listado incompleto: se omitieron ficheros por tamaño del store
      <span style={{ color: "var(--text-3)", fontStyle: "italic" }}>
        {" "}
        · Incomplete list: files omitted (store size cap)
      </span>
    </p>
  );
}

function OverridePlatformSection({ name, platform }: { name: string; platform: OverridePlatform }) {
  const groups = groupByCategory(platform.entries);

  return (
    <section
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        padding: "16px 18px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-card, 10px)",
      }}
    >
      <PlatformHeader platform={platform.platform} snapshot={platform.snapshot} />
      {platform.truncated && <TruncatedNotice />}
      {groups.map((g) => (
        <CategoryDisclosure key={g.category} name={name} platform={platform.platform} category={g.category} entries={g.entries} />
      ))}
    </section>
  );
}

// ── Header note / empty / loading / error panels ─────────────────────────────

function SectionHeader() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <GovernanceBadge governance="framework" label="gold" />
      <p style={{ fontSize: "13px", color: "var(--text-2)", margin: 0 }}>
        Un override es una copia entera del fichero: mientras exista, no recibe mejoras del framework
      </p>
      <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0, fontStyle: "italic" }}>
        An override is a full copy: while it exists, the file receives no framework updates
      </p>
    </div>
  );
}

function EmptyPanel() {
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
        Este proyecto no tiene overrides
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "13px", margin: "6px 0 0", fontStyle: "italic" }}>
        This project has no overrides
      </p>
      <p style={{ color: "var(--text-3)", fontSize: "12px", marginTop: "10px" }}>
        Se capturan al montar (<code>kuraka-mount.py</code>) y al cerrar Phase 7
      </p>
    </div>
  );
}

function LoadingPanel() {
  return <p style={{ color: "var(--text-2)", fontSize: "14px" }}>Cargando overrides…</p>;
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
        No se pudieron cargar los overrides
      </p>
      <p style={{ color: "var(--text-2)", fontSize: "12px", marginTop: "4px" }}>{message}</p>
    </div>
  );
}

// ── OverridesSection ─────────────────────────────────────────────────────────

interface OverridesSectionProps {
  name: string;
  enabled?: boolean;
}

export function OverridesSection({ name, enabled = true }: OverridesSectionProps) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["project-overrides", name],
    queryFn: () => fetchProjectOverrides(name),
    enabled,
    staleTime: Infinity,
  });

  if (isLoading) return <LoadingPanel />;
  if (isError) return <ErrorPanel error={error} />;
  if (!data) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <SectionHeader />
      {data.empty ? (
        <EmptyPanel />
      ) : (
        data.platforms.map((platform) => (
          <OverridePlatformSection key={platform.platform} name={name} platform={platform} />
        ))
      )}
    </div>
  );
}
