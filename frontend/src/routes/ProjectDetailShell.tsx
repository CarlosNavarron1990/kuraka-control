import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ProjectDetail } from "@kuraka-control/contracts";
import { fetchProjectDetail, NotFoundError } from "../api/projectDetail.js";
import { fetchRegistryPathCheck } from "../api/projectRegistryPath.js";
import { AppShell } from "../components/AppShell.js";
import { GovernanceBadge } from "../components/GovernanceBadge.js";
import { DriftBadge } from "../components/DriftBadge.js";
import { RegistryPathBadge } from "../components/RegistryPathBadge.js";
import { ConfigCard } from "../components/ConfigCard.js";
import { LayerTabContent } from "../components/LayerTabContent.js";
import { RetroTabContent } from "../components/RetroTabContent.js";
import { TelemetryTabContent } from "../components/TelemetryTabContent.js";
import { AgentsTabContent } from "../components/AgentsTabContent.js";

// ── Tab definitions ───────────────────────────────────────────────────────────

type ActiveTab = "config" | "layer" | "retro" | "telemetry" | "agents";

const INTERACTIVE_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: "config", label: "Config" },
  { id: "layer", label: "Project Layer" },
  { id: "retro", label: "RETRO" },
  { id: "telemetry", label: "Telemetría" },
  { id: "agents", label: "Agentes" },
];

// ── Inert action buttons (S7) ─────────────────────────────────────────────────

interface InertPillProps {
  label: string;
}

function InertPill({ label }: InertPillProps) {
  return (
    <button
      type="button"
      aria-disabled="true"
      className="inline-flex items-center gap-1 rounded-full text-xs font-medium"
      style={{
        padding: "9px 14px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--text-3)",
        cursor: "default",
        opacity: 0.6,
      }}
    >
      {label}
    </button>
  );
}

// ── Tabs bar ──────────────────────────────────────────────────────────────────

interface TabsBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

function TabsBar({ activeTab, onTabChange }: TabsBarProps) {
  return (
    <div
      className="flex items-end gap-0"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      {INTERACTIVE_TABS.map(({ id, label }) => {
        const isActive = id === activeTab;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className="text-sm font-medium"
            style={{
              padding: "8px 0",
              marginRight: "26px",
              color: isActive ? "var(--text)" : "var(--text-3)",
              cursor: "pointer",
              background: "none",
              border: "none",
              borderBottomWidth: "2px",
              borderBottomStyle: "solid",
              borderBottomColor: isActive ? "var(--accent)" : "transparent",
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ── Project header ────────────────────────────────────────────────────────────

interface DetailHeaderProps {
  project: ProjectDetail;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

function DetailHeader({ project, activeTab, onTabChange }: DetailHeaderProps) {
  // Own lazy query — evaluates registry-path drift independently of the
  // Agentes tab's overrides query (SCHEMA-FROZEN §1 D3: the badge lives in
  // the header, not inside the Agentes tab).
  const { data: registryPath } = useQuery({
    queryKey: ["registry-path", project.name],
    queryFn: () => fetchRegistryPathCheck(project.name),
    staleTime: Infinity,
  });

  return (
    <div className="flex flex-col" style={{ gap: "22px" }}>
      {/* Breadcrumb */}
      <p className="text-xs" style={{ color: "var(--text-3)", fontSize: "13px" }}>
        <Link to="/projects" className="hover:underline" style={{ color: "var(--text-3)" }}>
          Proyectos
        </Link>
        {" / "}
        <span>{project.name}</span>
      </p>

      {/* Header row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap" style={{ gap: "14px" }}>
          <h1 className="font-bold" style={{ color: "var(--text)", fontSize: "26px", lineHeight: 1.2 }}>
            {project.name}
          </h1>
          <GovernanceBadge governance={project.governance} />
          <DriftBadge drift={project.drift} />
          {registryPath && <RegistryPathBadge check={registryPath} />}
        </div>
        <div className="flex items-center" style={{ gap: "10px" }}>
          <InertPill label="Re-mount" />
          <InertPill label="Validate" />
          <InertPill label="Sync" />
        </div>
      </div>

      {/* Tabs */}
      <TabsBar activeTab={activeTab} onTabChange={onTabChange} />
    </div>
  );
}

// ── Loading / error panels ────────────────────────────────────────────────────

function LoadingPanel() {
  return (
    <div className="flex items-center justify-center flex-1" style={{ color: "var(--text-2)" }}>
      <p className="text-sm">Loading…</p>
    </div>
  );
}

function NotFoundPanel({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-2 text-center">
      <p className="text-base font-semibold" style={{ color: "var(--text)" }}>Project not found</p>
      <p className="text-sm" style={{ color: "var(--text-2)" }}>
        <code>{name}</code> is not registered in the vault.
      </p>
      <Link to="/projects" className="text-xs mt-2 hover:underline" style={{ color: "var(--jade)" }}>
        Back to Proyectos
      </Link>
    </div>
  );
}

function ErrorPanel({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "An unexpected error occurred.";
  return (
    <div
      className="flex flex-col gap-2 p-4 rounded-lg"
      style={{ background: "var(--surface)", border: "1px solid var(--accent)", maxWidth: "480px" }}
    >
      <p className="text-sm font-semibold" style={{ color: "var(--accent)" }}>Could not load project</p>
      <p className="text-xs" style={{ color: "var(--text-2)" }}>{message}</p>
    </div>
  );
}

// ── ProjectDetailShell ────────────────────────────────────────────────────────

/**
 * ProjectDetailShell — /projects/:name route.
 *
 * Fetches GET /api/projects/:name via fetchProjectDetail.
 * Local activeTab state: "config" (default) | "layer" | "retro" | "telemetry".
 *   "config"    → ConfigCard
 *   "layer"     → LayerTabContent (lazy fetch, enabled only when active)
 *   "retro"     → RetroTabContent (lazy; shares the ["project-cycles", name]
 *                 query with "telemetry", staleTime: Infinity — a tab switch
 *                 unmounts/remounts this component, but the shared query
 *                 cache is served instead of refetching)
 *   "telemetry" → TelemetryTabContent (same shared, infinite-stale query)
 *   "agents"    → AgentsTabContent (lazy; own ["project-overrides", name]
 *                 query, staleTime: Infinity)
 * DetailHeader runs its own lazy ["registry-path", name] query independently
 * of the active tab (Story C / SCHEMA-FROZEN §1 D3).
 */
export function ProjectDetailShell() {
  const { name } = useParams<{ name: string }>();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<ActiveTab>("config");

  const { data, isLoading, isError, error } = useQuery<ProjectDetail, Error>({
    queryKey: ["project", name],
    queryFn: () => fetchProjectDetail(name!),
    enabled: name !== undefined && name !== "",
    retry: (failureCount, err) => {
      if (err instanceof NotFoundError) return false;
      return failureCount < 2;
    },
  });

  const isNotFound = isError && error instanceof NotFoundError;

  return (
    <AppShell activePath={location.pathname}>
      {isLoading && <LoadingPanel />}
      {isNotFound && <NotFoundPanel name={name ?? ""} />}
      {isError && !isNotFound && (
        <div style={{ padding: "32px" }}>
          <ErrorPanel error={error} />
        </div>
      )}
      {!isLoading && !isError && data && (
        <div className="flex flex-col" style={{ padding: "32px", gap: "22px" }}>
          <DetailHeader project={data} activeTab={activeTab} onTabChange={setActiveTab} />
          {activeTab === "config" && <ConfigCard config={data.config} />}
          {activeTab === "layer" && (
            <LayerTabContent name={data.name} />
          )}
          {activeTab === "retro" && (
            <RetroTabContent name={data.name} />
          )}
          {activeTab === "telemetry" && (
            <TelemetryTabContent name={data.name} />
          )}
          {activeTab === "agents" && (
            <AgentsTabContent name={data.name} />
          )}
        </div>
      )}
    </AppShell>
  );
}
