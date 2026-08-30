/**
 * Ayllu — the `/ayllu` graph view (S9-3). Composes the live `/api/ayllu/*`
 * data hooks, the deterministic lane layout, and the graph/detail/prompt
 * components into a single screen. Zero data hardcoded: node count, edges,
 * and colors all come from the live map + tokens.css — never a baked list.
 *
 * Accessibility (PRODUCT.md): every node is a real focusable <button>, so
 * Tab order reaches it regardless of the canvas's current pan/zoom
 * position; the sr-only node index below is a pan/zoom-independent
 * keyboard/screen-reader path to the same nodes. GraphCanvas also supports
 * arrow-key pan and +/- zoom while focused, and skips its view transition
 * under `prefers-reduced-motion`.
 *
 * In-session drag only (Q3, AC 10): `computeLayout`'s output is copied into
 * local `useState` below and only ever updated via `setPositions` — never
 * mutated in place, and never written to any browser-persisted store or a
 * global state library. There is deliberately no button anywhere in this
 * screen that would reset a dragged node back to its computed position — a
 * page reload is the only way to clear session drag adjustments.
 */
import { useEffect, useState } from "react";
import type { AylluMap } from "@kuraka-control/contracts";
import { useAylluMap } from "../api/ayllu.js";
import { collectNodes, computeLayout, type GraphNodeKind, type LayoutPositions } from "../lib/graphLayout.js";
import { deriveRelationLines } from "../lib/graphSelection.js";
import { GraphCanvas } from "../components/graph/GraphCanvas.js";
import { AylluToggles } from "../components/graph/AylluToggles.js";
import { NodeDetailPanel, type SelectedNodeDetail } from "../components/graph/NodeDetailPanel.js";
import { PromptViewer } from "../components/graph/PromptViewer.js";
import { AppShell } from "../components/AppShell.js";
import "../components/graph/ayllu-graph.css";

function parseNodeKey(key: string): { kind: GraphNodeKind; id: string } {
  const separatorIndex = key.indexOf(":");
  return { kind: key.slice(0, separatorIndex) as GraphNodeKind, id: key.slice(separatorIndex + 1) };
}

function buildDetail(map: AylluMap, key: string): SelectedNodeDetail | null {
  const { kind, id } = parseNodeKey(key);
  const relations = deriveRelationLines(key, map);
  if (kind === "agent") {
    const agent = map.agents.find((candidate) => candidate.id === id);
    if (agent === undefined) return null;
    return { key, kind, id, desc: agent.desc, model: agent.model, phase: agent.phase, skills: agent.skills, ...relations };
  }
  if (kind === "skill") {
    const skill = map.skills.find((candidate) => candidate.id === id);
    if (skill === undefined) return null;
    return { key, kind, id, desc: skill.desc, invocable: skill.invocable, fork: skill.fork, ...relations };
  }
  const command = map.commands.find((candidate) => candidate.id === id);
  if (command === undefined) return null;
  return { key, kind, id, desc: command.desc, agents: command.agents, skills: command.skills, ...relations };
}

function AylluLoadingState() {
  return (
    <p role="status" style={{ color: "var(--text-2)" }}>
      Cargando mapa de agentes…
    </p>
  );
}

function AylluErrorState() {
  return (
    <p role="alert" style={{ color: "var(--gov-project)" }}>
      No se pudo cargar el mapa de agentes.
    </p>
  );
}

/** Always-in-DOM keyboard/screen-reader index — independent of pan/zoom viewport. */
function NodeIndex({ map, onSelect }: { map: AylluMap; onSelect: (key: string) => void }) {
  const nodes = collectNodes(map);
  return (
    <div className="sr-only focus-within:not-sr-only focus-within:static focus-within:block focus-within:p-2">
      <p style={{ color: "var(--text-2)" }}>
        Índice de nodos — alternativa accesible al mapa visual, disponible al enfocar con Tab.
      </p>
      <ul className="flex flex-col gap-1">
        {nodes.map((node) => (
          <li key={node.key}>
            <button type="button" onClick={() => onSelect(node.key)} style={{ color: "var(--jade)" }}>
              {node.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AylluHeader() {
  return (
    <header>
      <h1 className="text-2xl font-bold" style={{ color: "var(--accent)", fontFamily: "var(--ayllu-font-display)" }}>
        /ayllu — mapa de agentes
      </h1>
      <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
        Arrastrá con el mouse o usá el teclado (Tab entre nodos, flechas para desplazar el lienzo, +/- para zoom). Los
        cambios de posición no se guardan al recargar la página.
      </p>
    </header>
  );
}

interface AylluBoardProps {
  map: AylluMap;
  positions: LayoutPositions;
  selectedKey: string | null;
  selectedDetail: SelectedNodeDetail | null;
  promptOpen: boolean;
  showSkills: boolean;
  showCommands: boolean;
  onSelect: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
  onDeselect: () => void;
  onViewPrompt: () => void;
  onClosePrompt: () => void;
  onToggleSkills: () => void;
  onToggleCommands: () => void;
}

/** The loaded-state body: toggles, node index, canvas + detail panel, and the optional prompt modal. */
function AylluBoard({
  map,
  positions,
  selectedKey,
  selectedDetail,
  promptOpen,
  showSkills,
  showCommands,
  onSelect,
  onDragMove,
  onDeselect,
  onViewPrompt,
  onClosePrompt,
  onToggleSkills,
  onToggleCommands,
}: AylluBoardProps) {
  return (
    <>
      <AylluToggles
        showSkills={showSkills}
        showCommands={showCommands}
        onToggleSkills={onToggleSkills}
        onToggleCommands={onToggleCommands}
      />
      <NodeIndex map={map} onSelect={onSelect} />

      <div className="flex gap-4 items-start">
        <div className="flex-1 h-[70vh]">
          <GraphCanvas
            map={map}
            positions={positions}
            selectedKey={selectedKey}
            onSelectNode={onSelect}
            onDragMove={onDragMove}
            onDeselect={onDeselect}
            showSkills={showSkills}
            showCommands={showCommands}
          />
        </div>

        {selectedDetail !== null && (
          <NodeDetailPanel node={selectedDetail} onClose={onDeselect} onViewPrompt={onViewPrompt} />
        )}
      </div>

      {promptOpen && selectedDetail !== null && (
        <PromptViewer kind={selectedDetail.kind} id={selectedDetail.id} onClose={onClosePrompt} />
      )}
    </>
  );
}

/**
 * Owns the board's local session state (positions/selection/prompt) and its
 * derived `selectedDetail` — split out of `Ayllu()` so the route component
 * itself stays under `max_function_loc` (Phase 5 FIX 3).
 */
function useAylluBoardState(data: AylluMap | undefined) {
  const [positions, setPositions] = useState<LayoutPositions>({});
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);
  // Toggle defaults (D4): skills OFF (~30 nodes of noise), commands ON.
  // `useState` only — Q3 forbids PERSISTING this, not holding it in memory.
  const [showSkills, setShowSkills] = useState(false);
  const [showCommands, setShowCommands] = useState(true);

  useEffect(() => {
    if (data !== undefined) {
      // Copy computeLayout's output into local state (AC 8) — everything
      // below only ever calls setPositions; graphLayout.ts's return value
      // is never mutated in place.
      setPositions(computeLayout(data));
      setSelectedKey(null);
      setPromptOpen(false);
    }
  }, [data]);

  const handleDragMove = (key: string, x: number, y: number) => {
    setPositions((previous) => ({ ...previous, [key]: { x, y } }));
  };

  const handleSelect = (key: string) => {
    setSelectedKey(key);
    setPromptOpen(false);
  };

  const selectedDetail = data !== undefined && selectedKey !== null ? buildDetail(data, selectedKey) : null;

  return {
    positions,
    selectedKey,
    promptOpen,
    showSkills,
    showCommands,
    selectedDetail,
    handleDragMove,
    handleSelect,
    setSelectedKey,
    setPromptOpen,
    toggleSkills: () => setShowSkills((previous) => !previous),
    toggleCommands: () => setShowCommands((previous) => !previous),
  };
}

export function Ayllu() {
  const { data, isLoading, isError } = useAylluMap();
  const {
    positions,
    selectedKey,
    promptOpen,
    showSkills,
    showCommands,
    selectedDetail,
    handleDragMove,
    handleSelect,
    setSelectedKey,
    setPromptOpen,
    toggleSkills,
    toggleCommands,
  } = useAylluBoardState(data);

  return (
    <AppShell activePath="/ayllu">
      <div className="min-h-screen p-8 space-y-4" style={{ background: "var(--bg)", color: "var(--text)" }}>
        <AylluHeader />

        {isLoading && <AylluLoadingState />}
        {isError && <AylluErrorState />}

        {data !== undefined && (
          <AylluBoard
            map={data}
            positions={positions}
            selectedKey={selectedKey}
            selectedDetail={selectedDetail}
            promptOpen={promptOpen}
            showSkills={showSkills}
            showCommands={showCommands}
            onSelect={handleSelect}
            onDragMove={handleDragMove}
            onDeselect={() => setSelectedKey(null)}
            onViewPrompt={() => setPromptOpen(true)}
            onClosePrompt={() => setPromptOpen(false)}
            onToggleSkills={toggleSkills}
            onToggleCommands={toggleCommands}
          />
        )}
      </div>
    </AppShell>
  );
}
