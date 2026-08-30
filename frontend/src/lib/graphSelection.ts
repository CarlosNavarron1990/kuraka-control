/**
 * graphSelection — the single source of truth for "what's related to the
 * selected node" (freeze SCHEMA-FROZEN-REQ-20260829-S9C §4.1, §5, I9).
 * `computeRelatedSet` and `GraphEdgesLayer.buildEdges` independently derive
 * the SAME edge-key format from the SAME source arrays (`map.edges`,
 * `map.skillLinks`, `map.commands`) — that shared key template (§4.1's
 * table), not a runtime call from one to the other, is what keeps selection
 * and dimming from drifting apart (avoids a `components/` -> `lib/` ->
 * `components/` import cycle). `deriveRelationLines` reuses the same three
 * source arrays for `NodeDetailPanel`'s "recibe de / entrega a / convocado
 * por" text (§5.4) — never a parallel computation.
 */
import type { AylluMap } from "@kuraka-control/contracts";

export interface RelatedSet {
  nodeKeys: Set<string>;
  edgeKeys: Set<string>;
}

/** Every node/edge key touching `selectedKey` — always includes the
 *  selected node itself, so it's never treated as unrelated. Determinista, puro. */
export function computeRelatedSet(selectedKey: string, map: AylluMap): RelatedSet {
  const nodeKeys = new Set<string>([selectedKey]);
  const edgeKeys = new Set<string>();

  for (const edge of map.edges) {
    const fromKey = `agent:${edge.from}`;
    const toKey = `agent:${edge.to}`;
    if (fromKey === selectedKey || toKey === selectedKey) {
      edgeKeys.add(`rel:${edge.from}>${edge.to}`);
      nodeKeys.add(fromKey);
      nodeKeys.add(toKey);
    }
  }

  for (const link of map.skillLinks) {
    const agentKey = `agent:${link.agent}`;
    const skillKey = `skill:${link.skill}`;
    if (agentKey === selectedKey || skillKey === selectedKey) {
      edgeKeys.add(`sk:${link.agent}>${link.skill}`);
      nodeKeys.add(agentKey);
      nodeKeys.add(skillKey);
    }
  }

  for (const command of map.commands) {
    const commandKey = `command:${command.id}`;
    for (const agentId of command.agents) {
      const agentKey = `agent:${agentId}`;
      if (commandKey === selectedKey || agentKey === selectedKey) {
        edgeKeys.add(`cmd:${command.id}>agent:${agentId}`);
        nodeKeys.add(commandKey);
        nodeKeys.add(agentKey);
      }
    }
    for (const skillId of command.skills) {
      const skillKey = `skill:${skillId}`;
      if (commandKey === selectedKey || skillKey === selectedKey) {
        edgeKeys.add(`cmd:${command.id}>skill:${skillId}`);
        nodeKeys.add(commandKey);
        nodeKeys.add(skillKey);
      }
    }
  }

  return { nodeKeys, edgeKeys };
}

export interface RelationLines {
  receivesFrom: string[];
  deliversTo: string[];
  summonedBy: string[];
}

/** Text form of the selected node's relay/command edges (freeze §5.4, I5) —
 *  reuses the exact same source arrays as `computeRelatedSet`, just keeping
 *  DIRECTION (which the flat edge-key set does not) so `NodeDetailPanel` can
 *  render "recibe de" / "entrega a" / "convocado por" as plain text. */
export function deriveRelationLines(selectedKey: string, map: AylluMap): RelationLines {
  const receivesFrom: string[] = [];
  const deliversTo: string[] = [];
  const summonedBy: string[] = [];

  for (const edge of map.edges) {
    if (`agent:${edge.to}` === selectedKey) receivesFrom.push(edge.from);
    if (`agent:${edge.from}` === selectedKey) deliversTo.push(edge.to);
  }

  for (const command of map.commands) {
    const commandKey = `command:${command.id}`;
    if (commandKey === selectedKey) continue;
    const includesSelected =
      command.agents.some((agentId) => `agent:${agentId}` === selectedKey) ||
      command.skills.some((skillId) => `skill:${skillId}` === selectedKey);
    if (includesSelected) summonedBy.push(command.id);
  }

  return { receivesFrom, deliversTo, summonedBy };
}
