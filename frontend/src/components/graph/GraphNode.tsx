/**
 * GraphNode — one agent/skill/command node on the `/ayllu` canvas.
 * Draggable in-session via pointer events (AC 9) and via arrow keys when
 * focused (keyboard-equivalent drag — full keyboard nav, PRODUCT.md).
 * Rendered as a real `<button>` so native Tab order reaches it regardless
 * of the canvas's current pan/zoom transform.
 */
import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import type { GraphNodeKind } from "../../lib/graphLayout.js";

interface GraphNodeProps {
  nodeKey: string;
  kind: GraphNodeKind;
  label: string;
  agentKey?: string;
  x: number;
  y: number;
  selected: boolean;
  onSelect: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
}

const KIND_LABEL: Record<GraphNodeKind, string> = {
  agent: "agente",
  skill: "skill",
  command: "comando",
};

const NUDGE_STEP = 12;

export function GraphNode({ nodeKey, kind, label, agentKey, x, y, selected, onSelect, onDragMove }: GraphNodeProps) {
  const [focused, setFocused] = useState(false);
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

  const handleKeyDown = useCallback(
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

  return (
    <button
      type="button"
      data-testid="graph-node"
      className="absolute flex items-center gap-2 px-3 py-2 rounded-lg text-left w-56 cursor-grab active:cursor-grabbing"
      style={{
        transform: `translate(${x}px, ${y}px)`,
        background: "var(--surface)",
        border: `1px solid ${selected ? "var(--accent)" : "var(--border)"}`,
        boxShadow: focused ? "0 0 0 2px var(--accent)" : "none",
        touchAction: "none",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={() => onSelect(nodeKey)}
      aria-pressed={selected}
      aria-label={`${KIND_LABEL[kind]}: ${label}`}
    >
      {agentKey !== undefined && (
        <span
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ background: `var(--ag-${agentKey}, var(--ag-default))` }}
          aria-hidden="true"
        />
      )}
      <span className="text-sm font-medium truncate" style={{ color: "var(--text)" }}>
        {label}
      </span>
    </button>
  );
}
