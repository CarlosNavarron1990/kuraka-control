/**
 * GraphCanvas — pan/zoom container for the `/ayllu` graph (AC 11, 15, 16;
 * region layout SCHEMA-FROZEN-REQ-20260825-S9B; visual parity + selection
 * SCHEMA-FROZEN-REQ-20260829-S9C). Pan/zoom is a CSS `transform:
 * translate(...) scale(...)` on a wrapping div, driven by `useCanvasView`
 * (local state + pointer/wheel/keyboard handlers — no pan/zoom npm
 * dependency, AC 11). Accepts the raw `AylluMap` + a starting position map
 * and derives its own node/edge/region lists, so fixture-driven tests
 * assert directly against the fixture's own counts (AC 18, S3.10/S3.11).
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
 * Selection (S9-C §5): the related-set (`computeRelatedSet`) is derived
 * once here and threaded to both the node layer (`.dimmed`) and
 * `GraphEdgesLayer` (`.hot`/`.dimmed`) — one source of truth (I9). Escape
 * and a click on bare canvas background both clear the selection via
 * `onDeselect` (D4 clear-selection safeguards).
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
import { useEffect, useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, RefObject } from "react";
import type { AylluMap } from "@kuraka-control/contracts";
import { GraphNode } from "./GraphNode.js";
import { GraphEdgesLayer } from "./GraphEdgesLayer.js";
import { GraphRegionBackdrop, GraphRegionGroup } from "./GraphRegion.js";
import {
  collectNodes,
  layoutBounds,
  type GraphNodeRecord,
  type LayoutPositions,
  type RegionBlock,
} from "../../lib/graphLayout.js";
import { deriveFaseTxt } from "../../lib/graphDecor.js";
import { computeRelatedSet, type RelatedSet } from "../../lib/graphSelection.js";
import { useCanvasView } from "../../lib/useCanvasView.js";
import { useVisibleLayout } from "../../lib/useVisibleLayout.js";

interface GraphCanvasProps {
  map: AylluMap;
  positions: LayoutPositions;
  selectedKey: string | null;
  onSelectNode: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
  onDeselect: () => void;
  showSkills: boolean;
  showCommands: boolean;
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

/** `agent.region` isn't on `GraphNodeRecord` (only `decor.cyclePhase` is) —
 *  a tiny lookup against the map keeps `deriveFaseTxt`'s region fallback
 *  available without widening the record's frozen "one field" shape. */
function findAgentFaseTxt(map: AylluMap, agentId: string): string | undefined {
  const agent = map.agents.find((candidate) => candidate.id === agentId);
  return agent === undefined ? undefined : deriveFaseTxt(agent);
}

interface GraphRegionsLayerProps {
  blocks: RegionBlock[];
  map: AylluMap;
  nodesByKey: Map<string, GraphNodeRecord>;
  positions: LayoutPositions;
  selectedKey: string | null;
  relatedKeys: RelatedSet | null;
  onSelectNode: (key: string) => void;
  onDragMove: (key: string, x: number, y: number) => void;
}

/** One `GraphRegionGroup` per visible region, each wrapping its OWN member
 *  nodes — the real DOM nesting behind B7's ARIA group requirement. */
function GraphRegionsLayer({ blocks, map, nodesByKey, positions, selectedKey, relatedKeys, onSelectNode, onDragMove }: GraphRegionsLayerProps) {
  return (
    <>
      {blocks.map((block) => (
        <GraphRegionGroup key={block.id} block={block}>
          {block.memberKeys.map((key) => {
            const node = nodesByKey.get(key);
            const position = positions[key];
            if (node === undefined || position === undefined) return null;
            const dimmed = relatedKeys !== null && !relatedKeys.nodeKeys.has(key);
            return (
              <GraphNode
                key={key}
                nodeKey={key}
                kind={node.kind}
                label={node.label}
                decor={node.decor}
                faseTxt={node.kind === "agent" ? findAgentFaseTxt(map, node.id) : undefined}
                x={position.x}
                y={position.y}
                selected={selectedKey === key}
                dimmed={dimmed}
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
  blocks: RegionBlock[];
  showSkills: boolean;
  showCommands: boolean;
}

/** The transformed (pan/zoom) layer: region backdrops, edges, then region
 *  groups (title + nodes) — DOM/paint order keeps backdrops behind edges
 *  and both behind the actual nodes (see GraphRegion.tsx's own doc). */
function GraphViewport({ view, prefersReducedMotion, map, blocks, showSkills, showCommands, positions, relatedKeys, ...regionsLayerProps }: GraphViewportProps) {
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
      <GraphEdgesLayer map={map} positions={positions} showSkills={showSkills} showCommands={showCommands} relatedKeys={relatedKeys} />
      <GraphRegionsLayer blocks={blocks} map={map} positions={positions} relatedKeys={relatedKeys} {...regionsLayerProps} />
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

/** A click landing directly on the bare background (never bubbled from a
 *  node button) clears the selection (D4 safeguard). */
function handleCanvasClick(event: ReactMouseEvent<HTMLDivElement>, onDeselect: () => void): void {
  if (event.target !== event.currentTarget) return;
  onDeselect();
}

/** Escape clears the selection FIRST; every other key still drives
 *  `useCanvasView`'s pan/zoom (D4 safeguard). */
function handleCanvasKeyDown(
  event: ReactKeyboardEvent<HTMLDivElement>,
  onDeselect: () => void,
  handlePanZoomKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void,
): void {
  if (event.key === "Escape") {
    event.preventDefault();
    onDeselect();
    return;
  }
  handlePanZoomKeyDown(event);
}

function useCanvasNodes(map: AylluMap, selectedKey: string | null) {
  const nodes = collectNodes(map);
  const relatedKeys = useMemo(
    () => (selectedKey === null ? null : computeRelatedSet(selectedKey, map)),
    [map, selectedKey],
  );
  const nodesByKey = useMemo(() => new Map(nodes.map((node) => [node.key, node])), [nodes]);
  return { nodes, nodesByKey, relatedKeys };
}

export function GraphCanvas({ map, positions, selectedKey, onSelectNode, onDragMove, onDeselect, showSkills, showCommands }: GraphCanvasProps) {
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
  const { nodes, nodesByKey, relatedKeys } = useCanvasNodes(map, selectedKey);

  if (map.empty === true || nodes.length === 0) {
    return <AylluEmptyState />;
  }

  return (
    <div
      ref={containerRef}
      className="ayllu-canvas relative w-full h-full overflow-hidden rounded-lg"
      style={{ border: "1px solid var(--ayllu-line)" }}
      role="group"
      aria-label="Mapa de agentes, skills y comandos, agrupado por regiones. Arrastrable con el mouse; con el foco en el lienzo, las flechas desplazan la vista y +/- hacen zoom. Escape limpia la selección."
      tabIndex={0}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handleBackgroundPointerMove}
      onPointerUp={handleBackgroundPointerUp}
      onClick={(event) => handleCanvasClick(event, onDeselect)}
      onKeyDown={(event) => handleCanvasKeyDown(event, onDeselect, handleKeyDown)}
    >
      <GraphViewport
        view={view}
        prefersReducedMotion={prefersReducedMotion}
        map={map}
        blocks={blocks}
        nodesByKey={nodesByKey}
        positions={positions}
        selectedKey={selectedKey}
        relatedKeys={relatedKeys}
        onSelectNode={onSelectNode}
        onDragMove={onDragMove}
        showSkills={showSkills}
        showCommands={showCommands}
      />
    </div>
  );
}
