/**
 * GraphCanvas — pan/zoom container for the `/ayllu` graph (AC 11, 15, 16).
 * Pan/zoom is a CSS `transform: translate(...) scale(...)` on a wrapping
 * div, driven by local state and pointer/wheel events — no pan/zoom npm
 * dependency (AC 11). Accepts the raw `AylluMap` + a starting position map
 * and derives its own node/edge lists, so fixture-driven tests assert
 * directly against the fixture's own counts (AC 18, S3.10/S3.11).
 *
 * Keyboard: when focused, arrow keys pan and +/- zoom (clamped, same as the
 * mouse/wheel path) — a keyboard-operable equivalent of the pointer
 * gestures, on top of every node already being a real focusable <button>
 * (see Ayllu.tsx's sr-only node index for the pan/zoom-independent path).
 * Reduced motion (PRODUCT.md): the view transition is skipped entirely when
 * `prefers-reduced-motion: reduce` is set.
 */
import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from "react";
import type { AylluMap } from "@kuraka-control/contracts";
import { GraphNode } from "./GraphNode.js";
import { GraphEdge, EDGE_MARKER_ID } from "./GraphEdge.js";
import { collectNodes, GRAPH_NODE_HEIGHT, GRAPH_NODE_WIDTH, type LayoutPositions } from "../../lib/graphLayout.js";

interface CanvasEdge {
  key: string;
  fromKey: string;
  toKey: string;
  variant: "relay" | "skill";
}

interface GraphCanvasProps {
  map: AylluMap;
  positions: LayoutPositions;
  selectedKey: string | null;
  onSelectNode: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 2.0;
const ZOOM_STEP = 0.1;
const PAN_STEP = 40;

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

function buildEdges(map: AylluMap): CanvasEdge[] {
  return [
    ...map.edges.map((edge, index) => ({
      key: `relay:${index}:${edge.from}->${edge.to}`,
      fromKey: `agent:${edge.from}`,
      toKey: `agent:${edge.to}`,
      variant: "relay" as const,
    })),
    ...map.skillLinks.map((link, index) => ({
      key: `skill:${index}:${link.agent}->${link.skill}`,
      fromKey: `agent:${link.agent}`,
      toKey: `skill:${link.skill}`,
      variant: "skill" as const,
    })),
  ];
}

export function GraphCanvas({ map, positions, selectedKey, onSelectNode, onDragMove }: GraphCanvasProps) {
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const panOrigin = useRef<{ pointerX: number; pointerY: number; viewX: number; viewY: number } | null>(null);
  const prefersReducedMotion =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const handleWheel = useCallback((event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    setView((previous) => ({ ...previous, scale: clampScale(previous.scale - Math.sign(event.deltaY) * ZOOM_STEP) }));
  }, []);

  const handleBackgroundPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      if (typeof event.currentTarget.setPointerCapture === "function") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      panOrigin.current = { pointerX: event.clientX, pointerY: event.clientY, viewX: view.x, viewY: view.y };
    },
    [view.x, view.y],
  );

  const handleBackgroundPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = panOrigin.current;
    if (origin === null) return;
    const dx = event.clientX - origin.pointerX;
    const dy = event.clientY - origin.pointerY;
    setView((previous) => ({ ...previous, x: origin.viewX + dx, y: origin.viewY + dy }));
  }, []);

  const handleBackgroundPointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    panOrigin.current = null;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowUp":
        setView((previous) => ({ ...previous, y: previous.y + PAN_STEP }));
        break;
      case "ArrowDown":
        setView((previous) => ({ ...previous, y: previous.y - PAN_STEP }));
        break;
      case "ArrowLeft":
        setView((previous) => ({ ...previous, x: previous.x + PAN_STEP }));
        break;
      case "ArrowRight":
        setView((previous) => ({ ...previous, x: previous.x - PAN_STEP }));
        break;
      case "+":
      case "=":
        setView((previous) => ({ ...previous, scale: clampScale(previous.scale + ZOOM_STEP) }));
        break;
      case "-":
        setView((previous) => ({ ...previous, scale: clampScale(previous.scale - ZOOM_STEP) }));
        break;
      default:
        return;
    }
    event.preventDefault();
  }, []);

  const nodes = collectNodes(map);

  if (map.empty === true || nodes.length === 0) {
    return (
      <div
        data-testid="ayllu-empty-state"
        className="flex items-center justify-center h-full rounded-lg"
        style={{ background: "var(--surface)", border: "1px dashed var(--border)", color: "var(--text-2)" }}
      >
        <p>El vault no tiene agentes, skills ni comandos montados todavía.</p>
      </div>
    );
  }

  const edges = buildEdges(map);

  return (
    <div
      className="relative w-full h-full overflow-hidden rounded-lg"
      style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      role="group"
      aria-label="Mapa de agentes, skills y comandos. Arrastrable con el mouse; con el foco en el lienzo, las flechas desplazan la vista y +/- hacen zoom."
      tabIndex={0}
      onWheel={handleWheel}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handleBackgroundPointerMove}
      onPointerUp={handleBackgroundPointerUp}
      onKeyDown={handleKeyDown}
    >
      <div
        data-testid="graph-viewport"
        className="absolute top-0 left-0"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transformOrigin: "0 0",
          transition: prefersReducedMotion ? "none" : "transform 60ms ease-out",
        }}
      >
        <svg className="absolute overflow-visible pointer-events-none" width={1} height={1} aria-hidden="true">
          <defs>
            <marker id={EDGE_MARKER_ID} markerWidth={8} markerHeight={8} refX={7} refY={4} orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--cord)" />
            </marker>
          </defs>
          {edges.map((edge) => {
            const from = positions[edge.fromKey];
            const to = positions[edge.toKey];
            if (from === undefined || to === undefined) return null;
            return (
              <GraphEdge
                key={edge.key}
                from={{ x: from.x + GRAPH_NODE_WIDTH, y: from.y + GRAPH_NODE_HEIGHT / 2 }}
                to={{ x: to.x, y: to.y + GRAPH_NODE_HEIGHT / 2 }}
                variant={edge.variant}
              />
            );
          })}
        </svg>

        {nodes.map((node) => {
          const position = positions[node.key];
          if (position === undefined) return null;
          return (
            <GraphNode
              key={node.key}
              nodeKey={node.key}
              kind={node.kind}
              label={node.label}
              agentKey={node.kind === "agent" ? node.id : undefined}
              x={position.x}
              y={position.y}
              selected={selectedKey === node.key}
              onSelect={onSelectNode}
              onDragMove={onDragMove}
            />
          );
        })}
      </div>
    </div>
  );
}
