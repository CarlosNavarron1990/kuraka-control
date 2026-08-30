/**
 * GraphEdgesLayer — the graph's edge SVG (freeze SCHEMA-FROZEN-
 * REQ-20260829-S9C §4, §6 — promoted FIRME from the function GraphCanvas
 * used to keep internally). Owns:
 *  - `buildEdges`: relay + skill + command edges in one map pass (§4.1),
 *    with the frozen key format shared verbatim with `graphSelection.ts`
 *    (I9 — selection and dimming can never drift out of sync).
 *  - reciprocal-pair bow detection, over the `rel:*` key set ONLY — skill
 *    and command edges never bow (§4.2).
 *  - toggle filtering (`showSkills`/`showCommands`) and hot/dimmed
 *    assignment from the selection's related-set (D4).
 *  - the Bézier path render (mechanism-only labels, §4.3 — no live edge
 *    carries a `label` today, by design).
 */
import type { AylluMap } from "@kuraka-control/contracts";
import { GraphEdge } from "./GraphEdge.js";
import { NODE_DIMENSIONS } from "../../lib/graphDecor.js";
import type { GraphNodeKind, LayoutPositions } from "../../lib/graphLayout.js";
import type { RelatedSet } from "../../lib/graphSelection.js";

export interface CanvasEdge {
  key: string;
  fromKey: string;
  toKey: string;
  className: string;
  bow: number;
  label?: string;
}

const BOW_MAGNITUDE = 26;

/** Relay + skill + command edges, one map pass (freeze §4.1). Reciprocal
 *  bow (§4.2) is detected ONLY over the relay pair set. */
export function buildEdges(map: AylluMap): CanvasEdge[] {
  const relayPairs = new Set(map.edges.map((edge) => `${edge.from}>${edge.to}`));
  const relayEdges = map.edges.map((edge) => {
    const reciprocal = relayPairs.has(`${edge.to}>${edge.from}`);
    const bow = reciprocal ? (edge.from < edge.to ? 1 : -1) * BOW_MAGNITUDE : 0;
    return {
      key: `rel:${edge.from}>${edge.to}`,
      fromKey: `agent:${edge.from}`,
      toKey: `agent:${edge.to}`,
      className: "edge rel",
      bow,
    };
  });
  const skillEdges = map.skillLinks.map((link) => ({
    key: `sk:${link.agent}>${link.skill}`,
    fromKey: `agent:${link.agent}`,
    toKey: `skill:${link.skill}`,
    className: "edge sedge",
    bow: 0,
  }));
  const commandEdges = map.commands.flatMap((command) => [
    ...command.agents.map((agentId) => ({
      key: `cmd:${command.id}>agent:${agentId}`,
      fromKey: `command:${command.id}`,
      toKey: `agent:${agentId}`,
      className: "edge cmd",
      bow: 0,
    })),
    ...command.skills.map((skillId) => ({
      key: `cmd:${command.id}>skill:${skillId}`,
      fromKey: `command:${command.id}`,
      toKey: `skill:${skillId}`,
      className: "edge cmd",
      bow: 0,
    })),
  ]);
  return [...relayEdges, ...skillEdges, ...commandEdges];
}

function anchorPoint(key: string, positions: LayoutPositions, side: "from" | "to") {
  const position = positions[key];
  if (position === undefined) return undefined;
  const kind = key.slice(0, key.indexOf(":")) as GraphNodeKind;
  const { width, height } = NODE_DIMENSIONS[kind];
  return side === "from" ? { x: position.x + width, y: position.y + height / 2 } : { x: position.x, y: position.y + height / 2 };
}

function edgeState(edge: CanvasEdge, relatedKeys: RelatedSet | null): "" | " hot" | " dimmed" {
  if (relatedKeys === null) return "";
  return relatedKeys.edgeKeys.has(edge.key) ? " hot" : " dimmed";
}

interface GraphEdgesLayerProps {
  map: AylluMap;
  positions: LayoutPositions;
  showSkills: boolean;
  showCommands: boolean;
  relatedKeys: RelatedSet | null;
}

/** SVG layer: one Bézier `GraphEdge` per relay/skill/command edge whose
 *  kind toggle is on and both endpoints are positioned. */
export function GraphEdgesLayer({ map, positions, showSkills, showCommands, relatedKeys }: GraphEdgesLayerProps) {
  const edges = buildEdges(map).filter(
    (edge) => (!edge.className.includes("sedge") || showSkills) && (!edge.className.includes("cmd") || showCommands),
  );

  return (
    <svg className="absolute overflow-visible pointer-events-none" width={1} height={1} aria-hidden="true">
      {edges.map((edge) => {
        const from = anchorPoint(edge.fromKey, positions, "from");
        const to = anchorPoint(edge.toKey, positions, "to");
        if (from === undefined || to === undefined) return null;
        return (
          <GraphEdge
            key={edge.key}
            from={from}
            to={to}
            bow={edge.bow}
            className={`${edge.className}${edgeState(edge, relatedKeys)}`}
            label={edge.label}
          />
        );
      })}
    </svg>
  );
}
