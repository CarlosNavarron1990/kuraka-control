/**
 * GraphCanvas — pan/zoom container for the `/ayllu` graph (AC 11, 15, 16).
 * Pan/zoom is a CSS `transform: translate(...) scale(...)` on a wrapping
 * div, driven by `useCanvasView` (local state + pointer/wheel/keyboard
 * handlers — no pan/zoom npm dependency, AC 11). Accepts the raw `AylluMap`
 * + a starting position map and derives its own node/edge lists, so
 * fixture-driven tests assert directly against the fixture's own counts
 * (AC 18, S3.10/S3.11).
 *
 * Keyboard: when focused, arrow keys pan and +/- zoom (clamped, same as the
 * mouse/wheel path) — a keyboard-operable equivalent of the pointer
 * gestures, on top of every node already being a real focusable <button>
 * (see Ayllu.tsx's sr-only node index for the pan/zoom-independent path).
 * A focused node's own arrow-key nudge (GraphNode) stops propagation so it
 * never also pans the canvas underneath it (Phase 5 FIX 1).
 * Reduced motion (PRODUCT.md): the view transition is skipped entirely when
 * `prefers-reduced-motion: reduce` is set.
 */
import type { AylluMap } from "@kuraka-control/contracts";
import { GraphNode } from "./GraphNode.js";
import { GraphEdge, EDGE_MARKER_ID } from "./GraphEdge.js";
import {
  collectNodes,
  GRAPH_NODE_HEIGHT,
  GRAPH_NODE_WIDTH,
  type GraphNodeRecord,
  type LayoutPositions,
} from "../../lib/graphLayout.js";
import { useCanvasView } from "../../lib/useCanvasView.js";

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

function AylluEmptyState() {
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

/** SVG layer: marker defs + one `GraphEdge` per relay/skill link that has both endpoints positioned. */
function GraphEdgesLayer({ edges, positions }: { edges: CanvasEdge[]; positions: LayoutPositions }) {
  return (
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
  );
}

interface GraphNodesLayerProps {
  nodes: GraphNodeRecord[];
  positions: LayoutPositions;
  selectedKey: string | null;
  onSelectNode: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
}

/** One `GraphNode` per node that has a position — nodes without one (never happens post-layout) are skipped. */
function GraphNodesLayer({ nodes, positions, selectedKey, onSelectNode, onDragMove }: GraphNodesLayerProps) {
  return (
    <>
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
    </>
  );
}

interface GraphViewportProps extends Omit<GraphNodesLayerProps, "nodes"> {
  view: { x: number; y: number; scale: number };
  prefersReducedMotion: boolean;
  edges: CanvasEdge[];
  nodes: GraphNodeRecord[];
}

/** The transformed (pan/zoom) layer: edges + nodes, positioned in the shared `positions` space. */
function GraphViewport({
  view,
  prefersReducedMotion,
  edges,
  nodes,
  positions,
  selectedKey,
  onSelectNode,
  onDragMove,
}: GraphViewportProps) {
  return (
    <div
      data-testid="graph-viewport"
      className="absolute top-0 left-0"
      style={{
        transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
        transformOrigin: "0 0",
        transition: prefersReducedMotion ? "none" : "transform 60ms ease-out",
      }}
    >
      <GraphEdgesLayer edges={edges} positions={positions} />
      <GraphNodesLayer
        nodes={nodes}
        positions={positions}
        selectedKey={selectedKey}
        onSelectNode={onSelectNode}
        onDragMove={onDragMove}
      />
    </div>
  );
}

export function GraphCanvas({ map, positions, selectedKey, onSelectNode, onDragMove }: GraphCanvasProps) {
  const {
    view,
    containerRef,
    prefersReducedMotion,
    handleBackgroundPointerDown,
    handleBackgroundPointerMove,
    handleBackgroundPointerUp,
    handleKeyDown,
  } = useCanvasView();

  const nodes = collectNodes(map);

  if (map.empty === true || nodes.length === 0) {
    return <AylluEmptyState />;
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden rounded-lg"
      style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      role="group"
      aria-label="Mapa de agentes, skills y comandos. Arrastrable con el mouse; con el foco en el lienzo, las flechas desplazan la vista y +/- hacen zoom."
      tabIndex={0}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handleBackgroundPointerMove}
      onPointerUp={handleBackgroundPointerUp}
      onKeyDown={handleKeyDown}
    >
      <GraphViewport
        view={view}
        prefersReducedMotion={prefersReducedMotion}
        edges={buildEdges(map)}
        nodes={nodes}
        positions={positions}
        selectedKey={selectedKey}
        onSelectNode={onSelectNode}
        onDragMove={onDragMove}
      />
    </div>
  );
}
