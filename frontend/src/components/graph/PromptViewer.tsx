/**
 * PromptViewer — fetches and displays `doc/:kind/:id`'s `raw` verbatim
 * (AC 13, 15). Only mounted when the user opens it from NodeDetailPanel, so
 * `useAylluDoc` never fires for nodes nobody inspected.
 */
import { useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useAylluDoc } from "../../api/ayllu.js";
import type { AylluDocKind } from "@kuraka-control/contracts";

interface PromptViewerProps {
  kind: AylluDocKind;
  id: string;
  onClose: () => void;
}

export function PromptViewer({ kind, id, onClose }: PromptViewerProps) {
  const { data, isLoading, isError } = useAylluDoc(kind, id, true);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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
        {data !== undefined && (
          <pre
            data-testid="prompt-raw"
            className="overflow-auto text-xs font-mono whitespace-pre-wrap"
            style={{ color: "var(--text-2)" }}
          >
            {data.raw}
          </pre>
        )}
      </div>
    </div>
  );
}
