import type { RegistryPathCheck, RegistryPathStatus } from "@kuraka-control/contracts";
import { Badge, BadgeVariant } from "./Badge.js";

// ── RegistryPathBadge ─────────────────────────────────────────────────────────
//
// Header badge (Story C / REQ-20260901-S7, DetailHeader — NOT the Agentes
// tab, SCHEMA-FROZEN §1 D3): tells whether the registry's `path:` still
// points at a real, verifiable copy, without ever offering to fix it
// (I-C1/AC9 — read-only, informs, does not act).

interface RegistryPathDisplay {
  variant: BadgeVariant;
  label: string;
  labelEn: string;
}

/**
 * REGISTRY_PATH_DISPLAY_MAP — module-level owner of the status → display
 * mapping (LL-009, pattern of DriftBadge.tsx). `branch_differs` is dynamic
 * (names the two branches) and built by `buildLabel`/`buildLabelEn` below;
 * its map entries here are unused fallbacks for completeness.
 */
export const REGISTRY_PATH_DISPLAY_MAP: Record<RegistryPathStatus, RegistryPathDisplay> = {
  ok: { variant: "jade", label: "ruta verificada", labelEn: "path verified" },
  missing: {
    variant: "warning",
    label: "la ruta registrada no existe en disco",
    labelEn: "registered path does not exist on disk",
  },
  not_directory: {
    variant: "warning",
    label: "la ruta registrada no es un directorio",
    labelEn: "registered path is not a directory",
  },
  branch_differs: { variant: "accent", label: "", labelEn: "" },
  unverified: { variant: "muted", label: "ruta sin verificar", labelEn: "path unverified" },
};

const CONSEQUENCE_ES =
  "Los tabs Config, Project Layer y la sección jade de Agentes leen esta ruta; si no es la copia real, lo que muestran está desfasado";
const CONSEQUENCE_EN =
  "Config, Project Layer and the jade Agents section read this path; if it is not the real copy, what they show is stale";

function buildLabel(check: RegistryPathCheck): string {
  if (check.status === "branch_differs") {
    const branch = check.head_branch ?? "?";
    const backup = check.last_backup_branch ?? "?";
    return `copia en rama ${branch} · último respaldo desde ${backup}`;
  }
  return REGISTRY_PATH_DISPLAY_MAP[check.status].label;
}

function buildLabelEn(check: RegistryPathCheck): string {
  if (check.status === "branch_differs") {
    const branch = check.head_branch ?? "?";
    const backup = check.last_backup_branch ?? "?";
    return `copy on branch ${branch} · last backup from ${backup}`;
  }
  return REGISTRY_PATH_DISPLAY_MAP[check.status].labelEn;
}

// ── Component ─────────────────────────────────────────────────────────────────

interface RegistryPathBadgeProps {
  check: RegistryPathCheck;
}

/**
 * RegistryPathBadge — pill showing registry-path drift state, next to
 * DriftBadge in DetailHeader. Focusable (tabIndex=0) with the consequence
 * explained in `title` (hover/focus) and `aria-label` (screen reader) —
 * español primero, EN como subtítulo (AC8). No hard-coded colors — all via
 * CSS vars from tokens.css. Never renders an action.
 */
export function RegistryPathBadge({ check }: RegistryPathBadgeProps) {
  const variant = REGISTRY_PATH_DISPLAY_MAP[check.status].variant;
  const label = buildLabel(check);
  const labelEn = buildLabelEn(check);

  return (
    <span
      tabIndex={0}
      title={`${labelEn} — ${CONSEQUENCE_EN}`}
      aria-label={`${label}. ${CONSEQUENCE_ES}`}
    >
      <Badge variant={variant}>{label}</Badge>
    </span>
  );
}
