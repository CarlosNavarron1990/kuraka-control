/**
 * PromptViewer — fetches and displays `doc/:kind/:id` (AC 13, 15). Only
 * mounted when the user opens it from NodeDetailPanel, so `useAylluDoc`
 * never fires for nodes nobody inspected.
 *
 * Default view is the RAW text, verbatim (frozen contract: a prior story's
 * S3.18 test reads `data-testid="prompt-raw"` and asserts its `textContent`
 * equals the fetched `raw` byte-for-byte). Story F (REQ-20260903-S7b) adds an
 * opt-in "Renderizado" toggle for readability — deliberately NOT the default,
 * because this dialog exists to show exactly what the model receives:
 * whitespace, blank-line runs and indentation that a markdown render would
 * collapse are precisely what a prompt debugger needs to see untouched.
 */
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useAylluDoc } from "../../api/ayllu.js";
import type { AylluDocKind } from "@kuraka-control/contracts";
import { MarkdownBody } from "../../lib/markdown.js";

interface PromptViewerProps {
  kind: AylluDocKind;
  id: string;
  onClose: () => void;
}

type ViewMode = "raw" | "rendered";

function toggleButtonStyle(active: boolean) {
  return {
    color: active ? "var(--text)" : "var(--text-3)",
    background: active ? "var(--surface-2)" : "none",
    fontSize: "12px",
    padding: "4px 8px",
    borderRadius: "6px",
  };
}

function ViewModeToggle({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Modo de vista">
      <button type="button" onClick={() => onChange("raw")} aria-pressed={mode === "raw"} style={toggleButtonStyle(mode === "raw")}>
        Crudo
      </button>
      <button
        type="button"
        onClick={() => onChange("rendered")}
        aria-pressed={mode === "rendered"}
        style={toggleButtonStyle(mode === "rendered")}
      >
        Renderizado
      </button>
    </div>
  );
}

export function PromptViewer({ kind, id, onClose }: PromptViewerProps) {
  const { data, isLoading, isError } = useAylluDoc(kind, id, true);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<ViewMode>("raw");

  // Move focus into the dialog on open (WCAG 2.2 AA keyboard path) — the
  // close button is the natural first stop since it's always present.
  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-6 z-10"
      style={{ background: "rgba(13, 15, 18, 0.7)" }}
      role="dialog"
      aria-modal="true"
      aria-label={`Prompt completo de ${id}`}
      onKeyDown={handleKeyDown}
    >
      <div
        className="flex flex-col gap-3 p-4 rounded-lg max-w-3xl w-full max-h-[80vh]"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            {id}
          </h2>
          <div className="flex items-center gap-3">
            {data !== undefined && <ViewModeToggle mode={mode} onChange={setMode} />}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Cerrar prompt"
              style={{ color: "var(--text-3)" }}
            >
              ✕
            </button>
          </div>
        </div>

        {isLoading && (
          <p role="status" style={{ color: "var(--text-2)" }}>
            Cargando prompt…
          </p>
        )}
        {isError && (
          <p role="alert" style={{ color: "var(--gov-project)" }}>
            No se pudo cargar el prompt.
          </p>
        )}
        {data !== undefined && mode === "raw" && (
          <pre
            data-testid="prompt-raw"
            className="overflow-auto text-xs font-mono whitespace-pre-wrap"
            style={{ color: "var(--text-2)" }}
          >
            {data.raw}
          </pre>
        )}
        {data !== undefined && mode === "rendered" && (
          <MarkdownBody className="overflow-auto text-xs">{data.raw}</MarkdownBody>
        )}
      </div>
    </div>
  );
}
