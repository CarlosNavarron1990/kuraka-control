/**
 * Project overrides projection (Story A / REQ-20260901-S7, tab Agentes).
 *
 * Wire format for GET /api/projects/:name/overrides — a per-platform listing
 * of whole-file overrides snapshotted from `<vault>/projects/<slug>/overrides/`,
 * each compared against its current vault baseline. See
 * SCHEMA-FROZEN-REQ-20260901-S7.md §1 D1 (comparison state machine) and §2.1.
 */
import { z } from "zod";

/** App-owned: the walk SOLO entra en estos tres dirs (D-A5, LL-004). */
export const OverrideCategory = z.enum(["agents", "skills", "commands"]);
export type OverrideCategory = z.infer<typeof OverrideCategory>;

/** Función total sobre el override (orden §1 D1). */
export const OverrideComparison = z.enum([
  "identical",
  "divergent",
  "no_baseline",
  "not_comparable",
  "unreadable",
]);
export type OverrideComparison = z.infer<typeof OverrideComparison>;

export const OverrideEntry = z.object({
  category: OverrideCategory,
  rel_path: z.string(), // POSIX, relativo a <plataforma>/ (p.ej. "skills/x/SKILL.md")
  name: z.string(), // <n> si mapea (AC4); rel_path sin categoría si no
  hash: z.string().nullable(), // sha256 hex[0:12] del fichero almacenado; null ⇔ unreadable
  size_bytes: z.number().int().nullable(), // null ⇔ unreadable
  lines: z.number().int().nullable(), // null ⇔ unreadable
  baseline_rel_path: z.string().nullable(), // relativo al vault; null ⇔ no mapea (D-A2)
  baseline_exists: z.boolean(), // stat; false si baseline_rel_path === null
  baseline_lines: z.number().int().nullable(), // null si not_comparable | no_baseline | unreadable
  comparison: OverrideComparison,
});
export type OverrideEntry = z.infer<typeof OverrideEntry>;

export const OverridePlatform = z.object({
  platform: z.string(), // dirname externo (LL-008), NO enum
  snapshot: z.string().nullable(), // verbatim "YYYY-MM-DD" del MANIFEST; null sin MANIFEST/sin match
  entries: z.array(OverrideEntry),
  truncated: z.boolean(), // true si MAX_OVERRIDE_ENTRIES o profundidad > 3 omitió ficheros
});
export type OverridePlatform = z.infer<typeof OverridePlatform>;

export const ProjectOverridesResponse = z.object({
  name: z.string(),
  platforms: z.array(OverridePlatform), // orden alfabético por platform
  empty: z.boolean(), // ⇔ Σ entries === 0
});
export type ProjectOverridesResponse = z.infer<typeof ProjectOverridesResponse>;
