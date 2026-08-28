/**
 * graphLayout — deterministic REGION layout for the `/ayllu` graph view
 * (SCHEMA-FROZEN-REQ-20260825-S9B §3). Pure: no `Date.now()`, no
 * `Math.random()`, no DOM reads — the same `AylluMap` input always
 * produces the same output.
 *
 * The hierarchy is derived ENTIRELY from each agent's backend-classified
 * `region`/`cyclePhase` (and each node's `kind` for skills/commands) — this
 * module never references a specific agent id or a curated coordinate map
 * (freeze V9/B3). Grouping into six titled regions replaces the old
 * flat-lane-per-raw-phase-string layout (18 lanes / 6400px) that motivated
 * this rewrite.
 */
import type { AylluMap } from "@kuraka-control/contracts";
import { gridColumnsForWidth } from "./graphGrid.js";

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

/** One titled region (freeze §3.1): Ciclo, Entrada, On-demand, Comandos,
 *  Sin clasificar (only if non-empty), Skills (toggle-gated at render). */
export type RegionId = "cycle" | "entry" | "on-demand" | "commands" | "unclassified" | "skills";

export interface RegionBlock {
  id: RegionId;
  title: string;
  rect: { x: number; y: number; width: number; height: number };
  /** Node keys (`agent:`/`skill:`/`command:` prefixed) that belong to this region. */
  memberKeys: string[];
}

const LANE_WIDTH = 240;
const LANE_GAP_X = 48;
const REGION_GAP_X = 56;
const REGION_GAP_Y = 64;
const REGION_TITLE_HEIGHT = 40;
const NODE_GAP_Y = 20;
const START_X = 40;
const START_Y = 40;

/** Node width shared with GraphCanvas's edge-anchor math (keep in sync). */
export const GRAPH_NODE_WIDTH = 224;
export const GRAPH_NODE_HEIGHT = 64;

const REGION_TITLES: Record<RegionId, string> = {
  cycle: "Ciclo /kuraka · fases 1–7",
  entry: "Entrada · una vez por proyecto",
  "on-demand": "On-demand · fuera del ciclo",
  commands: "Comandos · los workflows que convocan al ayllu",
  unclassified: "Sin clasificar · no declarados en kuraka.md",
  skills: "Skills · pasos reutilizables",
};

/** Rows stack top-to-bottom; a row can hold >1 region side by side
 *  ("Entrada"/"On-demand" share the second band, freeze §3.1 item 2). */
const REGION_ROWS: RegionId[][] = [["cycle"], ["entry", "on-demand"], ["commands"], ["unclassified"], ["skills"]];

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

interface CyclePhaseKey {
  numeric: number;
  suffix: string;
}

/** `"4a"` -> `{numeric:4, suffix:"a"}`; `"5"` -> `{numeric:5, suffix:""}`;
 *  anything that doesn't match the shape -> `undefined` (goes to the
 *  trailing unphased column, D3). */
function parseCyclePhase(token: string | undefined): CyclePhaseKey | undefined {
  if (token === undefined) return undefined;
  const match = /^(\d+(?:\.\d+)?)([ab])?$/.exec(token);
  if (!match) return undefined;
  return { numeric: Number(match[1]), suffix: match[2] ?? "" };
}

/**
 * Cycle-region columns (D3): one column per distinct numeric `cyclePhase`
 * value present, ascending; agents sharing a numeric value stack in that
 * SAME column, ordered by suffix ("" < "a" < "b") then id. Agents without a
 * parseable `cyclePhase` land in one trailing column, ordered by id.
 */
function buildCycleColumns(map: AylluMap): string[][] {
  const numericColumns = new Map<number, { key: string; suffix: string }[]>();
  const unphased: string[] = [];

  for (const agent of map.agents) {
    if (agent.region !== "cycle") continue;
    const parsed = parseCyclePhase(agent.cyclePhase);
    const key = `agent:${agent.id}`;
    if (parsed === undefined) {
      unphased.push(key);
      continue;
    }
    const bucket = numericColumns.get(parsed.numeric) ?? [];
    bucket.push({ key, suffix: parsed.suffix });
    numericColumns.set(parsed.numeric, bucket);
  }

  const columns = Array.from(numericColumns.keys())
    .sort((a, b) => a - b)
    .map((numeric) =>
      numericColumns
        .get(numeric)!
        .sort((a, b) => a.suffix.localeCompare(b.suffix) || a.key.localeCompare(b.key))
        .map((entry) => entry.key),
    );

  if (unphased.length > 0) {
    columns.push([...unphased].sort((a, b) => a.localeCompare(b)));
  }
  return columns;
}

/** Every other region is one alphabetically-ordered column. */
function singleColumn(keys: string[]): string[][] {
  return keys.length === 0 ? [] : [[...keys].sort((a, b) => a.localeCompare(b))];
}

interface RegionSpec {
  id: RegionId;
  title: string;
  columns: string[][];
}

function buildRegionSpecs(map: AylluMap): RegionSpec[] {
  const agentKeysByRegion = (region: RegionId): string[] =>
    map.agents.filter((agent) => agent.region === region).map((agent) => `agent:${agent.id}`);

  const cycleSpec: RegionSpec = { id: "cycle", title: REGION_TITLES.cycle, columns: buildCycleColumns(map) };
  // Grid target width (defect B): the cycle region's own width, or one
  // lane as a floor so an empty cycle region still yields a valid grid.
  const gridTargetWidth = Math.max(regionWidth(cycleSpec), LANE_WIDTH);

  const specs: RegionSpec[] = [
    cycleSpec,
    { id: "entry", title: REGION_TITLES.entry, columns: singleColumn(agentKeysByRegion("entry")) },
    { id: "on-demand", title: REGION_TITLES["on-demand"], columns: singleColumn(agentKeysByRegion("on-demand")) },
    {
      id: "commands",
      title: REGION_TITLES.commands,
      columns: gridColumnsForWidth(map.commands.map((c) => `command:${c.id}`), gridTargetWidth, LANE_WIDTH, LANE_GAP_X),
    },
    { id: "unclassified", title: REGION_TITLES.unclassified, columns: singleColumn(agentKeysByRegion("unclassified")) },
    {
      id: "skills",
      title: REGION_TITLES.skills,
      columns: gridColumnsForWidth(map.skills.map((s) => `skill:${s.id}`), gridTargetWidth, LANE_WIDTH, LANE_GAP_X),
    },
  ];
  // Freeze §3.1 item 4: an empty region draws neither its band nor its
  // title. Generalized to every region, not only "unclassified" — an empty
  // "commands"/"entry"/"on-demand" band would otherwise render an empty box.
  return specs.filter((spec) => spec.columns.some((column) => column.length > 0));
}

function regionRowCount(spec: RegionSpec): number {
  return Math.max(1, ...spec.columns.map((column) => column.length));
}

function regionWidth(spec: RegionSpec): number {
  const columnCount = Math.max(1, spec.columns.length);
  return columnCount * LANE_WIDTH + (columnCount - 1) * LANE_GAP_X;
}

function regionHeight(spec: RegionSpec): number {
  const rows = regionRowCount(spec);
  return REGION_TITLE_HEIGHT + rows * GRAPH_NODE_HEIGHT + (rows - 1) * NODE_GAP_Y;
}

function placeRegion(spec: RegionSpec, regionX: number, regionY: number, positions: LayoutPositions): void {
  spec.columns.forEach((column, columnIndex) => {
    const columnX = regionX + columnIndex * (LANE_WIDTH + LANE_GAP_X);
    column.forEach((key, rowIndex) => {
      positions[key] = { x: columnX, y: regionY + REGION_TITLE_HEIGHT + rowIndex * (GRAPH_NODE_HEIGHT + NODE_GAP_Y) };
    });
  });
}

interface LayoutModel {
  positions: LayoutPositions;
  blocks: RegionBlock[];
}

function buildLayoutModel(map: AylluMap): LayoutModel {
  const specs = buildRegionSpecs(map);
  const positions: LayoutPositions = {};
  const blocks: RegionBlock[] = [];
  let y = START_Y;

  for (const rowIds of REGION_ROWS) {
    const rowSpecs = specs.filter((spec) => rowIds.includes(spec.id));
    if (rowSpecs.length === 0) continue;

    const rowHeight = Math.max(...rowSpecs.map(regionHeight));
    let x = START_X;
    for (const spec of rowSpecs) {
      const width = regionWidth(spec);
      placeRegion(spec, x, y, positions);
      blocks.push({
        id: spec.id,
        title: spec.title,
        rect: { x, y, width, height: rowHeight },
        memberKeys: spec.columns.flat(),
      });
      x += width + REGION_GAP_X;
    }
    y += rowHeight + REGION_GAP_Y;
  }

  return { positions, blocks };
}

/**
 * Lane assignment by region + cycle phase (freeze §3). The output is a
 * starting position map only: callers copy it into their own state and
 * never mutate the object this function returns (AC 8, unchanged from S9).
 */
export function computeLayout(map: AylluMap): LayoutPositions {
  return buildLayoutModel(map).positions;
}

/** Region metadata (title + bounding rect + member keys) for GraphCanvas's
 *  titled boxes/ARIA groups — geometrically consistent with `computeLayout`
 *  because both are derived from the same `buildLayoutModel` pass. */
export function computeRegionBlocks(map: AylluMap): RegionBlock[] {
  return buildLayoutModel(map).blocks;
}

/**
 * Overall bounding box of a position map (freeze §3.5) — used by
 * `GraphCanvas` to compute the scale that fits the WHOLE graph in its real
 * viewport (`fitScale`, D5). Pure: no DOM reads, just arithmetic over the
 * positions already computed.
 */
export function layoutBounds(positions: LayoutPositions): { width: number; height: number } {
  const keys = Object.keys(positions);
  if (keys.length === 0) return { width: 0, height: 0 };

  let maxX = 0;
  let maxY = 0;
  for (const key of keys) {
    const position = positions[key]!;
    maxX = Math.max(maxX, position.x + GRAPH_NODE_WIDTH);
    maxY = Math.max(maxY, position.y + GRAPH_NODE_HEIGHT);
  }
  return { width: maxX + START_X, height: maxY + START_Y };
}

/**
 * Restricts a position map to only `visibleKeys` (defect A of the Phase 6.8
 * smoke fix) — `GraphCanvas` feeds `layoutBounds` only rendered nodes
 * (region toggles applied), so a hidden region no longer inflates
 * `fitScale`'s zoom-out. Pure: a new object, `positions` is untouched.
 */
export function filterPositions(positions: LayoutPositions, visibleKeys: Iterable<string>): LayoutPositions {
  const keep = new Set(visibleKeys);
  const filtered: LayoutPositions = {};
  for (const key of Object.keys(positions)) {
    if (keep.has(key)) filtered[key] = positions[key]!;
  }
  return filtered;
}
