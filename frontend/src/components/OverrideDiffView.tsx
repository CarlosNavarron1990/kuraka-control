import { useQuery } from "@tanstack/react-query";
import type { DiffHunk, DiffLine, DiffLineKind } from "@kuraka-control/contracts";
import { fetchOverrideDiff } from "../api/overrideDiff.js";

// ── OverrideDiffView ─────────────────────────────────────────────────────────
//
// Renders the hunk-diff between one stored override and its current vault
// baseline (Story D / REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md
// §2.2 / §6). Mounted only inside a divergent row's open `<details>`
// (DivergentOverrideRow.tsx); `open` gates the fetch so a closed row never
// fetches (`enabled: open`). `staleTime: Infinity` — same lazy-tab pattern
// as OverridesSection: reopening reuses the cache, no refetch.

/** The frozen backend cap (`domain/overrideDiff.ts` MAX_DIFF_OUTPUT_LINES)
 *  — a code constant, mirrored here for display only; never a live store
 *  figure (I-A6 / rules/17 T9.1). */
const DIFF_OUTPUT_CAP_HINT = 2000;

interface DiffLineDisplay {
  sign: string;
  color: string;
}

/** DIFF_LINE_DISPLAY_MAP — module-level owner (LL-009) of the per-kind sign
 *  + color; colors and legend text verbatim from SCHEMA-FROZEN §6. The sign
 *  is always IN the text too (never color-only), per WCAG 1.4.1. */
export const DIFF_LINE_DISPLAY_MAP: Record<DiffLineKind, DiffLineDisplay> = {
  add: { sign: "+", color: "var(--jade)" },
  del: { sign: "−", color: "var(--accent)" },
  context: { sign: " ", color: "var(--text-3)" },
};

function Panel({ es, en }: { es: string; en: string }) {
  return (
    <div style={{ padding: "10px 2px" }}>
      <p style={{ color: "var(--text-2)", fontSize: "13px", margin: 0 }}>{es}</p>
      <p style={{ color: "var(--text-3)", fontSize: "12px", margin: "2px 0 0", fontStyle: "italic" }}>{en}</p>
    </div>
  );
}

function DiffLineRow({ line }: { line: DiffLine }) {
  const display = DIFF_LINE_DISPLAY_MAP[line.kind];
  return (
    <div style={{ color: display.color }}>
      {display.sign}
      {line.text}
    </div>
  );
}

function HunkBlock({ hunk }: { hunk: DiffHunk }) {
  return (
    <div>
      <div style={{ color: "var(--text-3)", background: "var(--surface-2)", padding: "2px 6px" }}>
        {`@@ −${hunk.old_start},${hunk.old_lines} +${hunk.new_start},${hunk.new_lines} @@`}
      </div>
      {hunk.lines.map((line, i) => (
        <DiffLineRow key={i} line={line} />
      ))}
    </div>
  );
}

interface OverrideDiffViewProps {
  name: string;
  platform: string;
  relPath: string;
  open: boolean;
}

export function OverrideDiffView({ name, platform, relPath, open }: OverrideDiffViewProps) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["override-diff", name, platform, relPath],
    queryFn: () => fetchOverrideDiff(name, platform, relPath),
    enabled: open,
    staleTime: Infinity,
  });

  if (isLoading) return <Panel es="Calculando diferencias…" en="Computing differences…" />;

  if (isError) {
    const message = error instanceof Error ? error.message : "Error inesperado";
    return <Panel es={`No se pudo calcular el diff (${message})`} en="Could not compute the diff" />;
  }

  if (!data) return null;

  if (data.comparison === "identical") {
    return <Panel es="Sin diferencias con el baseline actual" en="No differences from current baseline" />;
  }
  if (data.comparison === "no_baseline" || data.comparison === "not_comparable") {
    return <Panel es="Sin baseline contra el que comparar" en="No baseline to compare against" />;
  }
  if (data.comparison === "unreadable") {
    return <Panel es="No se pudo leer uno de los dos ficheros" en="Could not read one of the two files" />;
  }

  // F4: `empty && truncated` means the INPUT cap (MAX_DIFF_INPUT_LINES) fired
  // — no diff was ever computed (`structuredPatch` was never called). The
  // "incomplete" panel below is for the OUTPUT cap (some hunks kept, later
  // ones dropped) and would misreport both the cap value and that a diff
  // exists at all. No legend, no empty <pre> for this state.
  if (data.empty && data.truncated) {
    return (
      <Panel
        es="Diff no calculado: los dos ficheros suman más de 4000 líneas"
        en="Diff not computed: the two files together exceed 4000 lines"
      />
    );
  }

  return (
    <div>
      <p style={{ fontSize: "12px", color: "var(--text-3)", margin: "0 0 6px" }}>
        + solo en el override · − solo en el vault
        <span style={{ fontStyle: "italic" }}> · + override only · − vault only</span>
      </p>
      {data.truncated && (
        <Panel
          es={`Diff incompleto: supera la cota (${DIFF_OUTPUT_CAP_HINT} líneas)`}
          en="Diff incomplete: over the cap"
        />
      )}
      <pre
        style={{
          fontFamily: "monospace",
          fontSize: "12px",
          lineHeight: "1.5",
          whiteSpace: "pre",
          overflowX: "auto",
          margin: 0,
        }}
      >
        {data.hunks.map((hunk, i) => (
          <HunkBlock key={i} hunk={hunk} />
        ))}
      </pre>
    </div>
  );
}
