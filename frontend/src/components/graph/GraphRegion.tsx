/**
 * GraphRegion — the titled grouping chrome for one canvas region (Ciclo,
 * Entrada, On-demand, Comandos, Sin clasificar, Skills —
 * SCHEMA-FROZEN-REQ-20260825-S9B §3.1). Split into two pieces rendered at
 * different points of `GraphCanvas`'s paint order:
 *
 *  - `GraphRegionBackdrop`: the decorative box (`aria-hidden`), rendered
 *    BEFORE the edges SVG layer so a relay/skill line crossing a region
 *    never paints behind that region's opaque background.
 *  - `GraphRegionGroup`: the REAL accessible group — `role="group"` +
 *    `aria-label`, plus a visible text title (not just an SVG stroke, B7) —
 *    rendered AFTER the edges layer, wrapping that region's own nodes so a
 *    screen reader announces the group boundary on focus entry.
 *
 * `GraphRegionGroup` deliberately sets NO `position` of its own (stays
 * `position: static`). A `position:absolute` element only escapes to the
 * nearest POSITIONED ancestor for its containing block — a static wrapper
 * is skipped entirely — so nesting `GraphNode` here for accessibility never
 * perturbs its `transform`-driven coordinates against `GraphViewport`;
 * flat rendering and this nested rendering resolve to the exact same pixel.
 */
import type { ReactNode } from "react";
import type { RegionBlock } from "../../lib/graphLayout.js";

const BOX_PADDING = 16;

interface GraphRegionBackdropProps {
  block: RegionBlock;
}

export function GraphRegionBackdrop({ block }: GraphRegionBackdropProps) {
  const { rect } = block;
  return (
    <div
      aria-hidden="true"
      data-testid="graph-region-backdrop"
      className="absolute rounded-lg pointer-events-none"
      style={{
        transform: `translate(${rect.x - BOX_PADDING}px, ${rect.y - BOX_PADDING}px)`,
        width: rect.width + BOX_PADDING * 2,
        height: rect.height + BOX_PADDING * 2,
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
      }}
    />
  );
}

interface GraphRegionGroupProps {
  block: RegionBlock;
  children: ReactNode;
}

export function GraphRegionGroup({ block, children }: GraphRegionGroupProps) {
  return (
    <div role="group" aria-label={block.title} data-testid="graph-region" data-region-id={block.id}>
      <p
        className="absolute text-xs font-semibold uppercase tracking-wide"
        style={{ transform: `translate(${block.rect.x}px, ${block.rect.y}px)`, color: "var(--text-2)" }}
      >
        {block.title}
      </p>
      {children}
    </div>
  );
}
