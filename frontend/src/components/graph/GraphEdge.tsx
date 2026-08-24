/**
 * GraphEdge — one directional SVG edge between two node anchor points.
 * `variant: "relay"` renders a solid line (agent relay edge, `AylluEdge`);
 * `variant: "skill"` renders a dashed line (`AylluSkillLink`, D3) — the
 * freeze marks the dashed-vs-solid distinction as optional v1 polish, not a
 * normative AC, but it costs nothing and keeps the two edge kinds legible.
 */
export const EDGE_MARKER_ID = "ayllu-edge-arrow";

interface Point {
  x: number;
  y: number;
}

interface GraphEdgeProps {
  from: Point;
  to: Point;
  variant: "relay" | "skill";
}

export function GraphEdge({ from, to, variant }: GraphEdgeProps) {
  return (
    <line
      data-testid="graph-edge"
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      stroke="var(--cord)"
      strokeWidth={1.5}
      strokeDasharray={variant === "skill" ? "4 3" : undefined}
      markerEnd={`url(#${EDGE_MARKER_ID})`}
    />
  );
}
