/**
 * GraphCanvas — pan/zoom container for the `/ayllu` graph (AC 11, 15, 16;
 * region layout SCHEMA-FROZEN-REQ-20260825-S9B). Pan/zoom is a CSS
 * `transform: translate(...) scale(...)` on a wrapping div, driven by
 * `useCanvasView` (local state + pointer/wheel/keyboard handlers — no
 * pan/zoom npm dependency, AC 11). Accepts the raw `AylluMap` + a starting
 * position map and derives its own node/edge/region lists, so
 * fixture-driven tests assert directly against the fixture's own counts
 * (AC 18, S3.10/S3.11).
 *
 * `showSkills`/`showCommands` (D4, B4): toggles filter which regions/nodes/
 * edges RENDER — `computeLayout` already positioned every node regardless
 * (toggle-independent, V7); hiding a category never recomputes anything.
 *
 * `fitScale` (D5, §4.2): computed HERE (not in `Ayllu.tsx`) because this is
 * the component that owns the real pannable container via `useCanvasView`'s
 * `containerRef` — measuring it directly avoids threading a second,
 * easy-to-drift ref between two components for the same DOM node.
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
import { useEffect, useState } from "react";
import type { RefObject } from "react";
import type { AylluMap } from "@kuraka-control/contracts";
import { GraphNode } from "./GraphNode.js";
import { GraphEdge, EDGE_MARKER_ID } from "./GraphEdge.js";
import { GraphRegionBackdrop, GraphRegionGroup } from "./GraphRegion.js";
import {
  collectNodes,
  layoutBounds,
  GRAPH_NODE_HEIGHT,
  GRAPH_NODE_WIDTH,
  type GraphNodeRecord,
  type LayoutPositions,
  type RegionBlock,
} from "../../lib/graphLayout.js";
import { useCanvasView } from "../../lib/useCanvasView.js";
import { useVisibleLayout } from "../../lib/useVisibleLayout.js";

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
  showSkills: boolean;
  showCommands: boolean;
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

interface GraphRegionsLayerProps {
  blocks: RegionBlock[];
  nodesByKey: Map<string, GraphNodeRecord>;
  positions: LayoutPositions;
  selectedKey: string | null;
  onSelectNode: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
}

/** One `GraphRegionGroup` per visible region, each wrapping its OWN member
 *  nodes — the real DOM nesting behind B7's ARIA group requirement. */
function GraphRegionsLayer({ blocks, nodesByKey, positions, selectedKey, onSelectNode, onDragMove }: GraphRegionsLayerProps) {
  return (
    <>
      {blocks.map((block) => (
        <GraphRegionGroup key={block.id} block={block}>
          {block.memberKeys.map((key) => {
            const node = nodesByKey.get(key);
            const position = positions[key];
            if (node === undefined || position === undefined) return null;
            return (
              <GraphNode
                key={key}
                nodeKey={key}
                kind={node.kind}
                label={node.label}
                agentKey={node.kind === "agent" ? node.id : undefined}
                x={position.x}
                y={position.y}
                selected={selectedKey === key}
                onSelect={onSelectNode}
                onDragMove={onDragMove}
              />
            );
          })}
        </GraphRegionGroup>
      ))}
    </>
  );
}

interface GraphViewportProps extends Omit<GraphRegionsLayerProps, "blocks"> {
  view: { x: number; y: number; scale: number };
  prefersReducedMotion: boolean;
  edges: CanvasEdge[];
  blocks: RegionBlock[];
}

/** The transformed (pan/zoom) layer: region backdrops, edges, then region
 *  groups (title + nodes) — DOM/paint order keeps backdrops behind edges
 *  and both behind the actual nodes (see GraphRegion.tsx's own doc). */
function GraphViewport({ view, prefersReducedMotion, edges, blocks, ...regionsLayerProps }: GraphViewportProps) {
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
      {blocks.map((block) => (
        <GraphRegionBackdrop key={block.id} block={block} />
      ))}
      <GraphEdgesLayer edges={edges} positions={regionsLayerProps.positions} />
      <GraphRegionsLayer blocks={blocks} {...regionsLayerProps} />
    </div>
  );
}

/**
 * Watches `containerRef`'s real rendered size against `layoutBounds` and
 * reports the scale that fits the WHOLE graph in the viewport (D5), via
 * `setFitScale`. Stays a no-op in environments that can't measure real
 * layout (jsdom reports 0×0) — `useCanvasView` then keeps the fixed
 * `MIN_SCALE` floor exactly as before, so no test needs a real browser to
 * stay green. Takes the SAME `containerRef` object `useCanvasView` returns
 * (not a second ref) — a `position:absolute` node's `transform` origin
 * only makes sense measured against the one real DOM container.
 */
function useFitScaleEffect(
  containerRef: RefObject<HTMLDivElement>,
  positions: LayoutPositions,
  setFitScale: (scale: number) => void,
): void {
  useEffect(() => {
    const element = containerRef.current;
    if (element === null) return;
    const bounds = layoutBounds(positions);
    if (bounds.width === 0 || bounds.height === 0) return;

    const measure = () => {
      const { clientWidth, clientHeight } = element;
      if (clientWidth === 0 || clientHeight === 0) return;
      setFitScale(Math.min(clientWidth / bounds.width, clientHeight / bounds.height));
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [containerRef, positions, setFitScale]);
}

export function GraphCanvas({ map, positions, selectedKey, onSelectNode, onDragMove, showSkills, showCommands }: GraphCanvasProps) {
  const [fitScale, setFitScale] = useState<number | undefined>(undefined);
  const {
    view,
    containerRef,
    prefersReducedMotion,
    handleBackgroundPointerDown,
    handleBackgroundPointerMove,
    handleBackgroundPointerUp,
    handleKeyDown,
  } = useCanvasView(fitScale);
  const { blocks, visiblePositions } = useVisibleLayout(map, positions, showSkills, showCommands);
  useFitScaleEffect(containerRef, visiblePositions, setFitScale);

  const nodes = collectNodes(map);
  if (map.empty === true || nodes.length === 0) {
    return <AylluEmptyState />;
  }

  const nodesByKey = new Map(nodes.map((node) => [node.key, node]));
  const edges = buildEdges(map).filter((edge) => edge.variant !== "skill" || showSkills);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden rounded-lg"
      style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      role="group"
      aria-label="Mapa de agentes, skills y comandos, agrupado por regiones. Arrastrable con el mouse; con el foco en el lienzo, las flechas desplazan la vista y +/- hacen zoom."
      tabIndex={0}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handleBackgroundPointerMove}
      onPointerUp={handleBackgroundPointerUp}
      onKeyDown={handleKeyDown}
    >
      <GraphViewport
        view={view}
        prefersReducedMotion={prefersReducedMotion}
        edges={edges}
        blocks={blocks}
        nodesByKey={nodesByKey}
        positions={positions}
        selectedKey={selectedKey}
        onSelectNode={onSelectNode}
        onDragMove={onDragMove}
      />
    </div>
  );
}
