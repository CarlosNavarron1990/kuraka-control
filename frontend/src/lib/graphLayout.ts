/**
 * graphLayout — deterministic lane layout for the `/ayllu` graph view
 * (S9-3 AC 6–8). Pure: no `Date.now()`, no `Math.random()`, no DOM reads —
 * the same `AylluMap` input always produces the same output positions.
 */
import type { AylluMap } from "@kuraka-control/contracts";

export type GraphNodeKind = "agent" | "skill" | "command";

/** Stable composite key (`${kind}:${id}`) — ids are only unique per collection. */
export interface GraphNodeRecord {
  key: string;
  id: string;
  kind: GraphNodeKind;
  label: string;
}

export interface NodePosition {
  x: number;
  y: number;
}

export type LayoutPositions = Record<string, NodePosition>;

const UNPHASED_LANE = "__unphased__";
const LANE_WIDTH = 260;
const LANE_GAP_X = 60;
const NODE_HEIGHT = 64;
const NODE_GAP_Y = 24;
const START_X = 40;
const START_Y = 40;

/** Node width shared with GraphCanvas's edge-anchor math (keep in sync). */
export const GRAPH_NODE_WIDTH = 224;
export const GRAPH_NODE_HEIGHT = NODE_HEIGHT;

/** Flattens agents/skills/commands into one ordered list with stable composite keys. */
export function collectNodes(map: AylluMap): GraphNodeRecord[] {
  return [
    ...map.agents.map((agent) => ({
      key: `agent:${agent.id}`,
      id: agent.id,
      kind: "agent" as const,
      label: agent.id,
    })),
    ...map.skills.map((skill) => ({
      key: `skill:${skill.id}`,
      id: skill.id,
      kind: "skill" as const,
      label: skill.id,
    })),
    ...map.commands.map((command) => ({
      key: `command:${command.id}`,
      id: command.id,
      kind: "command" as const,
      label: command.id,
    })),
  ];
}

function phaseLaneKey(phase: string | undefined): string {
  return phase !== undefined && phase.length > 0 ? phase : UNPHASED_LANE;
}

/**
 * Lane assignment (AC 7): agent nodes grouped by `phase`, with unphased
 * agents sharing one trailing lane; skill and command nodes each get one
 * dedicated lane positioned after ALL agent-phase lanes. Within a lane,
 * nodes are ordered alphabetically by `id` — never insertion order.
 *
 * The output is a starting position map only (AC 8): callers copy it into
 * their own state and never mutate the object this function returns.
 */
export function computeLayout(map: AylluMap): LayoutPositions {
  const phaseKeys = new Set<string>();
  for (const agent of map.agents) {
    phaseKeys.add(phaseLaneKey(agent.phase));
  }

  const orderedPhases = Array.from(phaseKeys)
    .filter((phase) => phase !== UNPHASED_LANE)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (phaseKeys.has(UNPHASED_LANE)) {
    orderedPhases.push(UNPHASED_LANE);
  }

  const lanes = [...orderedPhases.map((phase) => `agent:${phase}`), "skill", "command"];

  const laneMembers = new Map<string, string[]>(lanes.map((lane) => [lane, []]));

  for (const agent of map.agents) {
    laneMembers.get(`agent:${phaseLaneKey(agent.phase)}`)?.push(`agent:${agent.id}`);
  }
  for (const skill of map.skills) laneMembers.get("skill")?.push(`skill:${skill.id}`);
  for (const command of map.commands) laneMembers.get("command")?.push(`command:${command.id}`);

  const positions: LayoutPositions = {};
  lanes.forEach((lane, laneIndex) => {
    const x = START_X + laneIndex * (LANE_WIDTH + LANE_GAP_X);
    const members = [...(laneMembers.get(lane) ?? [])].sort((a, b) => a.localeCompare(b));
    members.forEach((key, rowIndex) => {
      positions[key] = { x, y: START_Y + rowIndex * (NODE_HEIGHT + NODE_GAP_Y) };
    });
  });

  return positions;
}
