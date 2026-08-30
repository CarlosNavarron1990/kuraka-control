/**
 * graphDecor — pure agent-node decoration derivation + per-kind node
 * dimensions (SCHEMA-FROZEN-REQ-20260829-S9C §3.1-3.3). Split out of
 * graphLayout.ts (freeze §6, pre-authorized CREATE) to keep both files
 * under `conventions.max_frontend_file_loc`. No DOM, no ids hardcoded —
 * every value is derived from the `AylluAgent`/`AylluMap` argument.
 */
import type { AylluAgent, AylluMap, AylluRegion } from "@kuraka-control/contracts";
import type { GraphNodeKind } from "./graphLayout.js";

/** Fixed box size per node kind (freeze §3.1, R2) — shared by graphLayout's
 *  region sizing and the edge layer's anchor math. */
export const NODE_DIMENSIONS: Record<GraphNodeKind, { width: number; height: number }> = {
  agent: { width: 200, height: 96 },
  skill: { width: 150, height: 28 },
  command: { width: 150, height: 56 },
};

export type TierId = "t-fable" | "t-opus" | "t-sonnet" | "t-haiku";

const TIER_BY_MODEL: Record<string, TierId> = {
  fable: "t-fable",
  opus: "t-opus",
  sonnet: "t-sonnet",
  haiku: "t-haiku",
};

/**
 * Total function (freeze §1.1, I1): an unrecognized model NEVER defaults to
 * a tier — the prototype defaulted unknown models to "opus", which is
 * exactly the bug this freeze forbids repeating.
 */
export function tierClass(model: string): TierId | null {
  return TIER_BY_MODEL[model.trim().toLowerCase()] ?? null;
}

/** Agent-node governance decoration (freeze §3.2). Only agent nodes carry it. */
export interface AgentNodeDecor {
  model: string;
  cyclePhase?: string;
  preloadedSkills: string[];
  maxTurns?: number;
  canWrite: boolean;
  hasMemory: boolean;
}

/** Same short label the `.sub` line shows and the aria-label reuses (§3.3). */
const REGION_PHASE_LABEL: Record<AylluRegion, string> = {
  cycle: "ciclo",
  entry: "entrada",
  "on-demand": "on-demand",
  unclassified: "sin clasificar",
};

/** `cyclePhase` when present; otherwise the region's short label — the
 *  SAME text the node's `.sub` line and its aria-label both show. */
export function deriveFaseTxt(agent: AylluAgent): string {
  return agent.cyclePhase ?? REGION_PHASE_LABEL[agent.region];
}

/**
 * Derives one agent's governance decoration (E2: `disallowed`/`memory`
 * absent or blank never lie — `canWrite` defaults true, `hasMemory` false).
 * `map` is needed for `skillLinks`, which isn't on `AylluAgent` itself.
 */
export function deriveAgentDecor(agent: AylluAgent, map: AylluMap): AgentNodeDecor {
  const preloadedSkills = map.skillLinks
    .filter((link) => link.agent === agent.id && link.kind === "preloaded")
    .map((link) => link.skill);
  return {
    model: agent.model,
    cyclePhase: agent.cyclePhase,
    preloadedSkills,
    maxTurns: agent.maxTurns,
    canWrite: !(agent.disallowed ?? "").includes("Write"),
    hasMemory: agent.memory !== undefined && agent.memory.trim() !== "",
  };
}

/** 0 skills -> omitted; 1 -> "{a}"; 2 -> "{a} y {b}"; >2 -> "{a}, {b} y {N}
 *  más" with N = total - 2 (mirrors the visual "+N" chip, freeze §3.3). */
function skillsSegment(preloadedSkills: string[]): string | null {
  const [a, b, ...rest] = preloadedSkills;
  if (a === undefined) return null;
  if (b === undefined) return `skills precargadas: ${a}`;
  if (rest.length === 0) return `skills precargadas: ${a} y ${b}`;
  return `skills precargadas: ${a}, ${b} y ${rest.length} más`;
}

/**
 * Literal accessible-name template (freeze §3.3, D5) — every glyph the node
 * renders (◆ ⟳ 🛇 ◈) is `aria-hidden`; this prose string is the only way a
 * screen reader learns the governance data. Composition rules:
 *  - `" · "` separator, no colon after "agente".
 *  - `fase {faseTxt}` always emitted (model + fase are the minimum identity).
 *  - `máx {n} turnos` only if `maxTurns` is defined.
 *  - `sin escritura` only if `canWrite === false`.
 *  - `con memoria` only if `hasMemory === true`.
 */
export function buildAgentAriaLabel(decor: AgentNodeDecor, id: string, faseTxt: string): string {
  const segments = [
    `agente ${id}`,
    `modelo ${decor.model}`,
    `fase ${faseTxt}`,
    decor.maxTurns !== undefined ? `máx ${decor.maxTurns} turnos` : null,
    decor.canWrite === false ? "sin escritura" : null,
    decor.hasMemory ? "con memoria" : null,
    skillsSegment(decor.preloadedSkills),
  ];
  return segments.filter((segment): segment is string => segment !== null).join(" · ");
}
