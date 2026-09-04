/**
 * Domain layer — pure hunk-diff between an override and its vault baseline
 * (Story D / REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §1 D7 /
 * §3.2). No fs, no process.env, no external I/O — `diff@^9.0.0` (jsdiff) is
 * a pure library import, which does not break domain purity (`layers.md`
 * prohibits I/O, not imports).
 *
 * Direction is FROZEN: vault (baseline) = "old", override (store) = "new".
 * `add` = only in the override, `del` = only in the vault (§1 D7).
 *
 * Caps are MEASURED, not estimated (freeze CAL-D): the largest live pair
 * (`bol-cert-no-deudor skills/kuraka.md`, 362 vs 544 lines) produces 16
 * hunks / 307 diff-lines in 3.6 ms; a 3000-vs-3000 pathological pair takes
 * 692 ms (6002 diff-lines); a 12000-vs-12000 pair takes 11.4 s. The two caps
 * below leave ~4x margin over the live worst case and cut the pathological
 * case off well under 0.5 s.
 */
import { structuredPatch } from "diff";
import type { DiffHunk, DiffLineKind } from "@kuraka-control/contracts";
import { countLines } from "./overrides.js";

/** Unified-diff context window (§3.2). */
export const DIFF_CONTEXT_LINES = 3;

/** Sum of the two input files' line counts above which NO diff is computed
 *  at all (`structuredPatch` is never called) — measured, freeze CAL-D. */
export const MAX_DIFF_INPUT_LINES = 4000;

/** Sum of the mapped hunk lines above which trailing hunks are dropped
 *  WHOLE (never split mid-hunk) — measured, freeze CAL-D. */
export const MAX_DIFF_OUTPUT_LINES = 2000;

export interface DiffTextsResult {
  hunks: DiffHunk[];
  truncated: boolean;
}

/**
 * `line[0]`: `"+"` → add, `"-"` → del, anything else (context space) →
 * context. `text` is `line.slice(1)`. The jsdiff-internal `"\ No newline at
 * end of file"` marker line never reaches this function — it is filtered
 * out beforehand (see `diffTexts`, F3).
 */
function _lineKind(line: string): DiffLineKind {
  if (line.startsWith("+")) return "add";
  if (line.startsWith("-")) return "del";
  return "context";
}

/** jsdiff splices this literal marker into `hunk.lines` when a file's final
 *  chunk has no trailing newline (verified against `diff@9.0.0` output for a
 *  "fin sin \n" pair) — it is a display hint, not a line of EITHER input
 *  file. Freeze §3.2 specified `text = line.slice(1)` "in every case"; this
 *  is a deliberate deviation (F3, RETRO REQ-20260903-S7b): mapping/counting
 *  the marker as a context line painted a phantom line in the rendered diff
 *  and inflated it against `MAX_DIFF_OUTPUT_LINES`. */
function _isJsdiffNoNewlineMarker(line: string): boolean {
  return line.startsWith("\\");
}

/**
 * Maps a baseline/override text pair to hunks, or `{ hunks: [], truncated: true }`
 * without ever calling `structuredPatch` when the combined input exceeds
 * `MAX_DIFF_INPUT_LINES` (AC1). Whole hunks accumulate into the output while
 * the running total stays within `MAX_DIFF_OUTPUT_LINES`; the first hunk
 * that would not fit is dropped along with every hunk after it, and
 * `truncated` is set — a hunk is never split mid-way.
 */
export function diffTexts(baseline: string, override: string): DiffTextsResult {
  if (countLines(baseline) + countLines(override) > MAX_DIFF_INPUT_LINES) {
    return { hunks: [], truncated: true };
  }

  const patch = structuredPatch("baseline", "override", baseline, override, "", "", {
    context: DIFF_CONTEXT_LINES,
  });

  const hunks: DiffHunk[] = [];
  let outputLines = 0;
  let truncated = false;

  for (const h of patch.hunks) {
    const lines = h.lines
      .filter((line) => !_isJsdiffNoNewlineMarker(line))
      .map((line) => ({ kind: _lineKind(line), text: line.slice(1) }));

    if (outputLines + lines.length > MAX_DIFF_OUTPUT_LINES) {
      truncated = true;
      break;
    }

    hunks.push({
      old_start: h.oldStart,
      old_lines: h.oldLines,
      new_start: h.newStart,
      new_lines: h.newLines,
      lines,
    });
    outputLines += lines.length;
  }

  return { hunks, truncated };
}
