/**
 * GraphNode — one agent/skill/command node on the `/ayllu` canvas (freeze
 * SCHEMA-FROZEN-REQ-20260829-S9C §3 — the "nodo rico"). Draggable in-session
 * via pointer events (AC 9) and via arrow keys when focused (keyboard-
 * equivalent drag — full keyboard nav, PRODUCT.md). Rendered as a real
 * `<button>` so native Tab order reaches it regardless of the canvas's
 * current pan/zoom transform.
 *
 * Governance decoration (§3.2-3.4) — model-tier border/glow, preloaded-skill
 * chips, max-turns, write-lock, memory marker — renders ONLY for `kind ===
 * "agent"`. Every glyph (◆ ⟳ 🛇 ◈ +N) is `aria-hidden` (I6): the composed
 * accessible name (§3.3, `buildAgentAriaLabel`) carries the same
 * information in prose. Focus ring and the dimmed-safeguard opacity restore
 * (I3) are CSS-only (`:focus-visible` in ayllu-graph.css) — no local
 * "focused" state needed here anymore.
 */
import { useCallback, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import type { GraphNodeKind } from "../../lib/graphLayout.js";
import { buildAgentAriaLabel, tierClass, type AgentNodeDecor } from "../../lib/graphDecor.js";

interface GraphNodeProps {
  nodeKey: string;
  kind: GraphNodeKind;
  label: string;
  decor?: AgentNodeDecor;
  faseTxt?: string;
  x: number;
  y: number;
  selected: boolean;
  dimmed: boolean;
  onSelect: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
}

const KIND_LABEL: Record<GraphNodeKind, string> = {
  agent: "agente",
  skill: "skill",
  command: "comando",
};

const NUDGE_STEP = 12;
const MAX_VISIBLE_CHIPS = 2;

function useNodeDrag(nodeKey: string, x: number, y: number, onDragMove: (key: string, x: number, y: number) => void) {
  const dragOrigin = useRef<{ pointerX: number; pointerY: number; nodeX: number; nodeY: number } | null>(null);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (typeof event.currentTarget.setPointerCapture === "function") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      dragOrigin.current = { pointerX: event.clientX, pointerY: event.clientY, nodeX: x, nodeY: y };
    },
    [x, y],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const origin = dragOrigin.current;
      if (origin === null) return;
      const dx = event.clientX - origin.pointerX;
      const dy = event.clientY - origin.pointerY;
      onDragMove(nodeKey, origin.nodeX + dx, origin.nodeY + dy);
    },
    [nodeKey, onDragMove],
  );

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    dragOrigin.current = null;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  return { handlePointerDown, handlePointerMove, handlePointerUp };
}

function useNodeKeyNudge(nodeKey: string, x: number, y: number, onDragMove: (key: string, x: number, y: number) => void) {
  return useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      switch (event.key) {
        case "ArrowUp":
          event.preventDefault();
          event.stopPropagation();
          onDragMove(nodeKey, x, y - NUDGE_STEP);
          break;
        case "ArrowDown":
          event.preventDefault();
          event.stopPropagation();
          onDragMove(nodeKey, x, y + NUDGE_STEP);
          break;
        case "ArrowLeft":
          event.preventDefault();
          event.stopPropagation();
          onDragMove(nodeKey, x - NUDGE_STEP, y);
          break;
        case "ArrowRight":
          event.preventDefault();
          event.stopPropagation();
          onDragMove(nodeKey, x + NUDGE_STEP, y);
          break;
        default:
          break;
      }
    },
    [nodeKey, onDragMove, x, y],
  );
}

interface AgentNodeContentProps {
  id: string;
  decor: AgentNodeDecor;
  faseTxt: string;
}

/** `.aid` / `.sub` / `.row` (chips + turns + lock + memory) — freeze §3.4.
 *  Every glyph is decorative (`aria-hidden`); the button's own aria-label
 *  already carries the same facts in prose (§3.3). */
function AgentNodeContent({ id, decor, faseTxt }: AgentNodeContentProps) {
  const visibleSkills = decor.preloadedSkills.slice(0, MAX_VISIBLE_CHIPS);
  const extraSkills = decor.preloadedSkills.length - visibleSkills.length;
  return (
    <>
      <div className="aid">{id}</div>
      <div className="sub">
        {decor.model} · {faseTxt}
      </div>
      <div className="row">
        {visibleSkills.map((skill) => (
          <span key={skill} className="skc" title={skill} aria-hidden="true">
            ◆ {skill}
          </span>
        ))}
        {extraSkills > 0 && (
          <span className="skc" aria-hidden="true">
            +{extraSkills}
          </span>
        )}
        {decor.maxTurns !== undefined && (
          <span className="mini" aria-hidden="true">
            {decor.maxTurns}⟳
          </span>
        )}
        {decor.canWrite === false && (
          <span className="mini lock" aria-hidden="true">
            🛇
          </span>
        )}
        {decor.hasMemory && (
          <span className="mini memb" aria-hidden="true">
            ◈
          </span>
        )}
      </div>
    </>
  );
}

function nodeClassName(kind: GraphNodeKind, tier: string | null, selected: boolean, dimmed: boolean): string {
  return [
    "node",
    kind === "skill" ? "skillnode" : kind === "command" ? "cmdnode" : null,
    tier,
    selected ? "sel" : null,
    dimmed ? "dimmed" : null,
  ]
    .filter((cls): cls is string => cls !== null)
    .join(" ");
}

export function GraphNode({ nodeKey, kind, label, decor, faseTxt, x, y, selected, dimmed, onSelect, onDragMove }: GraphNodeProps) {
  const { handlePointerDown, handlePointerMove, handlePointerUp } = useNodeDrag(nodeKey, x, y, onDragMove);
  const handleKeyDown = useNodeKeyNudge(nodeKey, x, y, onDragMove);

  const agentContent = kind === "agent" && decor !== undefined && faseTxt !== undefined ? { decor, faseTxt } : null;
  const tier = agentContent !== null ? tierClass(agentContent.decor.model) : null;
  const ariaLabel =
    agentContent !== null
      ? buildAgentAriaLabel(agentContent.decor, label, agentContent.faseTxt)
      : `${KIND_LABEL[kind]}: ${label}`;

  return (
    <button
      type="button"
      data-testid="graph-node"
      className={`absolute text-left cursor-grab active:cursor-grabbing ${nodeClassName(kind, tier, selected, dimmed)}`}
      style={{ transform: `translate(${x}px, ${y}px)`, touchAction: "none" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      onClick={() => onSelect(nodeKey)}
      aria-pressed={selected}
      aria-label={ariaLabel}
    >
      {agentContent !== null ? (
        <AgentNodeContent id={label} decor={agentContent.decor} faseTxt={agentContent.faseTxt} />
      ) : kind === "command" ? (
        <>
          <div className="aid">{label}</div>
          <div className="sub">{KIND_LABEL.command}</div>
        </>
      ) : (
        <span className="aid">{label}</span>
      )}
    </button>
  );
}
