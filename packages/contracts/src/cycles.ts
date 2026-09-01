/**
 * Archived cycles projection (Story A / REQ-20260831-S6, tabs RETRO + Telemetría).
 *
 * Wire format for GET /api/projects/:name/cycles — POST-CURATION shape only.
 * The contract is strict on the curated OUTPUT; tolerance for the raw vault
 * meta.yaml / telemetry.json lives in the curation layer
 * (backend/src/domain/cycles.ts), NOT here (invariant I-7: the backend
 * GUARANTEES it always produces a value this schema accepts).
 *
 * Split out of index.ts per SCHEMA-FROZEN-REQ-20260831-S6.md §4 (mandatory,
 * not contingent — index.ts was already at 349/400 LOC).
 */
import { z } from "zod";

/** One run of telemetry — post-curation. `phase` ALWAYS travels as a string:
 *  curation coerces a numeric raw value (`5.5` → `"5.5"`, `1` → `"1"`) —
 *  9 live instances, e.g. guai-home-marketplace/REQ-20260707 run[0] phase: 1.
 *  `agent` stays string-only (0 non-string instances observed). */
export const CycleRun = z.object({
  phase: z.string(),
  agent: z.string(),
  total_tokens: z.number().optional(),
  tool_uses: z.number().optional(),
  duration_ms: z.number().optional(),
  budget_ok: z.boolean().optional(),
  produced: z.string().optional(),
  mode: z.string().optional(),
  status: z.string().optional(),
});
export type CycleRun = z.infer<typeof CycleRun>;

export const CycleTelemetry = z.object({
  req_name: z.string().optional(),
  mode: z.string().optional(),
  runs: z.array(CycleRun), // ALWAYS an array: [] when the raw JSON has no `runs` (4 live instances)
});
export type CycleTelemetry = z.infer<typeof CycleTelemetry>;

export const Cycle = z.object({
  req: z.string(), // dirname from readdir — NEVER meta.yaml's own `req` field
  archived_at: z.string().nullable(), // YYYY-MM-DD verbatim, NOT a Date
  verdict: z.string(), // free prose; "" = no verdict. NO enum (LL-008)
  has_telemetry: z.boolean(), // DERIVED: === (telemetry !== null). Never read from meta.yaml
  branch: z.string().nullable(),
  suite_version: z.coerce.string().nullable(), // semver may arrive numeric from the yaml
  retro: z.string().nullable(), // full RETRO body; null if absent/unreadable
  telemetry: CycleTelemetry.nullable(), // null ⇔ no file or unrecoverable JSON
});
export type Cycle = z.infer<typeof Cycle>;

export const ProjectCyclesResponse = z.object({
  name: z.string(),
  cycles: z.array(Cycle),
  empty: z.boolean(), // true ⇔ cycles.length === 0
});
export type ProjectCyclesResponse = z.infer<typeof ProjectCyclesResponse>;
