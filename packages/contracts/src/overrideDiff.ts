/**
 * Override-vs-baseline diff projection (Story D / REQ-20260903-S7b, tab
 * Agentes). Wire format for GET /api/projects/:name/overrides/diff — the
 * changed hunks between one stored override and its current vault baseline,
 * computed server-side. See SCHEMA-FROZEN-REQ-20260903-S7b.md §2.2.
 */
import { z } from "zod";
import { OverrideComparison } from "./overrides.js";

/** `platform` is COMPARED against the store's dirents server-side, never
 *  joined into a path (I-D1); `path` is the `rel_path` from the overrides
 *  listing and passes the 5-step containment algorithm (§4.2). */
export const OverrideDiffQuery = z.object({
  platform: z.string().regex(/^[A-Za-z0-9_-]+$/),
  path: z.string().min(1),
});
export type OverrideDiffQuery = z.infer<typeof OverrideDiffQuery>;

export const DiffLineKind = z.enum(["context", "add", "del"]);
export type DiffLineKind = z.infer<typeof DiffLineKind>;

/** No `+`/`-`/space prefix — that lives in `kind`, never duplicated in `text`. */
export const DiffLine = z.object({ kind: DiffLineKind, text: z.string() });
export type DiffLine = z.infer<typeof DiffLine>;

export const DiffHunk = z.object({
  old_start: z.number().int(),
  old_lines: z.number().int(),
  new_start: z.number().int(),
  new_lines: z.number().int(),
  lines: z.array(DiffLine),
});
export type DiffHunk = z.infer<typeof DiffHunk>;

export const OverrideDiffResponse = z.object({
  name: z.string(),
  platform: z.string(), // dirent name, never the raw request value
  rel_path: z.string(), // validated rel (echo) — never an absolute path (I-D5)
  baseline_rel_path: z.string().nullable(),
  comparison: OverrideComparison, // re-evaluated in THIS read (S7 D1)
  baseline_lines: z.number().int().nullable(),
  override_lines: z.number().int().nullable(),
  hunks: z.array(DiffHunk), // [] unless comparison === "divergent"
  truncated: z.boolean(), // input over MAX_DIFF_INPUT_LINES or output over MAX_DIFF_OUTPUT_LINES
  empty: z.boolean(), // ⇔ hunks.length === 0
});
export type OverrideDiffResponse = z.infer<typeof OverrideDiffResponse>;
