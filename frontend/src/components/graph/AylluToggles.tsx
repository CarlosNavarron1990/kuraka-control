/**
 * AylluToggles — the region-visibility toggle bar for `/ayllu` (Phase 5 FIX 1
 * of REQ-20260823-S9-ayllu-map's fix-run: extracted out of `Ayllu.tsx` to
 * keep that route under `max_frontend_file_loc`). Purely presentational —
 * ephemeral `useState` ownership stays in `Ayllu.tsx`'s `useAylluBoardState`
 * (Q3: never persisted).
 */
import type { CSSProperties } from "react";

interface AylluTogglesProps {
  showSkills: boolean;
  showCommands: boolean;
  onToggleSkills: () => void;
  onToggleCommands: () => void;
}

const TOGGLE_BUTTON_STYLE = (active: boolean): CSSProperties => ({
  background: active ? "var(--accent)" : "var(--surface-2)",
  color: active ? "var(--bg)" : "var(--text-2)",
  border: "1px solid var(--border)",
});

/** Skills default OFF (D4: ~30 nodes of noise); commands default ON — the defaults themselves live in `Ayllu.tsx`. */
export function AylluToggles({ showSkills, showCommands, onToggleSkills, onToggleCommands }: AylluTogglesProps) {
  return (
    <div className="flex gap-2" role="group" aria-label="Filtros de regiones del mapa">
      <button
        type="button"
        aria-pressed={showSkills}
        onClick={onToggleSkills}
        className="px-3 py-1.5 rounded-md text-sm font-medium"
        style={TOGGLE_BUTTON_STYLE(showSkills)}
      >
        Mostrar skills
      </button>
      <button
        type="button"
        aria-pressed={showCommands}
        onClick={onToggleCommands}
        className="px-3 py-1.5 rounded-md text-sm font-medium"
        style={TOGGLE_BUTTON_STYLE(showCommands)}
      >
        Mostrar comandos
      </button>
    </div>
  );
}
