/**
 * GraphEdge — one Bézier SVG edge between two node anchor points (freeze
 * SCHEMA-FROZEN-REQ-20260829-S9C §4.2). Presentational-pure: it only knows
 * `from`/`to`/`bow`/`className`/`label` — never the map, never how `bow` was
 * derived (that's `GraphEdgesLayer`'s job, §4.1-4.2).
 *
 * Geometry verbatim from the digest §F generator: horizontal curves use
 * `k = max(40, |Δx|·0.45)`; vertical curves use `k = max(36, |Δy|·0.45)`.
 * Orientation is picked by whichever delta dominates — the prototype's own
 * generator branches the same way it lays out lanes (mostly left-to-right).
 * The label's mechanism-only anchor point (§4.3) is `(mx, my − 7 + bow·0.6)`.
 */

export interface Point {
  x: number;
  y: number;
}

interface GraphEdgeProps {
  from: Point;
  to: Point;
  bow: number;
  className: string;
  label?: string;
}

interface EdgeGeometry {
  d: string;
  labelX: number;
  labelY: number;
}

function buildPath(from: Point, to: Point, bow: number): EdgeGeometry {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  let d: string;
  if (horizontal) {
    const k = Math.max(40, Math.abs(dx) * 0.45);
    const s = dx >= 0 ? 1 : -1;
    d = `M ${from.x} ${from.y} C ${from.x + s * k} ${from.y + bow}, ${to.x - s * k} ${to.y + bow}, ${to.x} ${to.y}`;
  } else {
    const k = Math.max(36, Math.abs(dy) * 0.45);
    const s = dy >= 0 ? 1 : -1;
    d = `M ${from.x} ${from.y} C ${from.x + bow} ${from.y + s * k}, ${to.x + bow} ${to.y - s * k}, ${to.x} ${to.y}`;
  }
  return { d, labelX: (from.x + to.x) / 2, labelY: (from.y + to.y) / 2 - 7 + bow * 0.6 };
}

export function GraphEdge({ from, to, bow, className, label }: GraphEdgeProps) {
  const { d, labelX, labelY } = buildPath(from, to, bow);
  return (
    <>
      <path data-testid="graph-edge" className={className} d={d} />
      {label !== undefined && (
        <g data-testid="graph-edge-label" aria-hidden="true">
          <rect className="ebg" x={labelX - 20} y={labelY - 8} width={40} height={13} rx={2} />
          <text className="elabel" x={labelX} y={labelY} textAnchor="middle">
            {label}
          </text>
        </g>
      )}
    </>
  );
}
