/**
 * Ayllu map service — pure(-ish) transform over repository-read strings
 * (no `fs`, no `env`; takes `vaultRoot` explicitly, AC 1). Parses
 * frontmatter + body markers with a field-for-field parity to the Python
 * reference (`kuraka-map.py`, D1 — read-only reference, never invoked from
 * a production path).
 */
import matter from "gray-matter";
import type {
  AylluAgent,
  AylluCommand,
  AylluEdge,
  AylluMap,
  AylluSkill,
  AylluSkillLink,
} from "@kuraka-control/contracts";
import {
  checkVaultRoot,
  listAgentIds,
  listCommandIds,
  listSkillIds,
  readAgentRaw,
  readCommandRaw,
  readSkillRaw,
  readSuiteVersion,
} from "../repositories/aylluRepository.js";
import type { AgentClassification } from "./ayllu-classify.js";
import { classifyAgents } from "./ayllu-classify.js";

/** AC 4 — resolves the string-vs-array ambiguity gray-matter introduces. */
export function normalizeListField(v: unknown): string | undefined {
  if (v == null) return undefined;
  return Array.isArray(v) ? v.join(", ") : String(v);
}

/** AC 5 — real array (primary) or bracket-string fallback; never `undefined`. */
export function normalizeSkills(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") {
    return v
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/** AC 6 — verbatim body-marker extraction (`**Label:** value`). */
export function marker(body: string, label: string): string {
  const re = new RegExp(`\\*\\*${label}:?\\*\\*:?\\s*(.+)`);
  const m = body.match(re);
  return m ? (m[1] ?? "").trim() : "";
}

/** AC 7 — verbatim backtick-reference extraction, filtered to a live id universe. */
export function refs(text: string, universe: Set<string>): string[] {
  const TICK = /`([A-Za-z0-9_./-]+)`/g;
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = TICK.exec(text)) !== null) {
    const t = (m[1] ?? "").replace(/^\/+|\/+$/g, "");
    if (universe.has(t) && !out.includes(t)) out.push(t);
  }
  return out;
}

/** AC 9 — verbatim phase-label mechanism (display-only, unrelated to edges). */
function extractPhase(body: string): string | undefined {
  const phase =
    marker(body, "Phase") ||
    marker(body, "Phases") ||
    marker(body, "Invoked") ||
    marker(body, "Trigger") ||
    marker(body, "Mode");
  const extra = [...body.matchAll(/^### Phase ([\d.]+)/gm)].map((m) => m[1]);
  const finalPhase = extra.length > 1 ? `Phases ${extra.join(" + ")}` : phase;
  return finalPhase || undefined;
}

/** AC 8 — symmetric-dedupe + self-loop exclusion. */
export function dedupeEdges(rawEdges: AylluEdge[]): AylluEdge[] {
  const seen = new Set<string>();
  return rawEdges.filter((e) => {
    if (e.from === e.to) return false;
    const key = `${e.from}\x00${e.to}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * `region`/`cyclePhase` are stamped onto every agent AFTER this stage, from
 * one classifier pass over `kuraka.md` (S9B, `buildAylluMap` below) — never
 * derived per-agent here, so a malformed agent file cannot influence them
 * (SCHEMA-FROZEN-REQ-20260825-S9B §1.2).
 */
type UnclassifiedAgent = Omit<AylluAgent, "region" | "cyclePhase">;

interface AgentParseResult {
  agent: UnclassifiedAgent;
  rawEdges: AylluEdge[];
  skillRefs: { skillId: string; kind: "preloaded" | "uses" }[];
}

/**
 * FIX 1 — a malformed-frontmatter file must degrade to a minimal,
 * edge-less node (same spirit as AC 10's marker-less safe default) rather
 * than throw and abort the whole map build. Kept close to its one call
 * site since it is only ever reached from `parseAgentFile`'s catch.
 */
function degradedAgent(id: string): AgentParseResult {
  return {
    agent: {
      id,
      model: "",
      maxTurns: undefined,
      tools: undefined,
      disallowed: undefined,
      memory: undefined,
      skills: [],
      desc: "",
      phase: undefined,
    },
    rawEdges: [],
    skillRefs: [],
  };
}

/** AC 3, 4-11 — parse one agent file into its node + raw edges + skill refs. */
function parseAgentFile(
  vaultRoot: string,
  id: string,
  agentIdSet: Set<string>,
  skillIdSet: Set<string>,
): AgentParseResult {
  const raw = readAgentRaw(vaultRoot, id);
  let data: unknown;
  let body: string;
  try {
    ({ data, content: body } = matter(raw));
  } catch {
    return degradedAgent(id);
  }
  const fm = data as Record<string, unknown>;
  const skills = normalizeSkills(fm.skills);

  const agent: UnclassifiedAgent = {
    id,
    model: String(fm.model ?? ""),
    maxTurns: typeof fm.maxTurns === "number" ? fm.maxTurns : undefined,
    tools: normalizeListField(fm.tools),
    disallowed: normalizeListField(fm.disallowedTools),
    memory: typeof fm.memory === "string" ? fm.memory : undefined,
    skills,
    desc: String(fm.description ?? ""),
    phase: extractPhase(body),
  };

  // AC 8 — recv/deliv edges ONLY (no "auto" edges, per S9-1 AC 8's exclusion).
  const rawEdges: AylluEdge[] = [
    ...refs(marker(body, "Receives from"), agentIdSet).map((src) => ({ from: src, to: id })),
    ...refs(marker(body, "Delivers to"), agentIdSet).map((dst) => ({ from: id, to: dst })),
  ];

  // Freeze section 2.2 — one link per (agent, skill); "preloaded" from
  // frontmatter, "uses" from a body backtick reference; preloaded wins.
  const skillRefs: AgentParseResult["skillRefs"] = [
    ...skills.filter((s) => skillIdSet.has(s)).map((s) => ({ skillId: s, kind: "preloaded" as const })),
    ...refs(body, skillIdSet).map((s) => ({ skillId: s, kind: "uses" as const })),
  ];

  return { agent, rawEdges, skillRefs };
}

/** AC 12 — skill frontmatter parsing. */
function parseSkillFile(vaultRoot: string, id: string): AylluSkill {
  const raw = readSkillRaw(vaultRoot, id);
  let data: unknown;
  try {
    ({ data } = matter(raw));
  } catch {
    return { id, desc: "", invocable: true, fork: false };
  }
  const fm = data as Record<string, unknown>;
  const userInvocable = fm["user-invocable"];
  return {
    id,
    desc: String(fm.description ?? ""),
    invocable: userInvocable !== "false" && userInvocable !== false,
    fork: fm.context === "fork",
  };
}

/** AC 12 — command frontmatter parsing. */
function parseCommandFile(
  vaultRoot: string,
  id: string,
  agentIdSet: Set<string>,
  skillIdSet: Set<string>,
): AylluCommand {
  const raw = readCommandRaw(vaultRoot, id);
  let data: unknown;
  let body: string;
  try {
    ({ data, content: body } = matter(raw));
  } catch {
    return { id, desc: "", agents: [], skills: [] };
  }
  const fm = data as Record<string, unknown>;
  return {
    id,
    desc: String(fm.description ?? ""),
    agents: refs(body, agentIdSet),
    skills: refs(body, skillIdSet),
  };
}

function addSkillLink(
  map: Map<string, AylluSkillLink>,
  agent: string,
  skill: string,
  kind: "preloaded" | "uses",
): void {
  const key = `${agent}\x00${skill}`;
  const existing = map.get(key);
  if (existing?.kind === "preloaded") return; // preloaded already wins
  map.set(key, { agent, skill, kind });
}

/**
 * S9B — stamps `region`/`cyclePhase` from ONE classifier pass onto every
 * agent, including `degradedAgent()` output: classification comes from
 * `kuraka.md`'s tables, not from the agent's own (possibly broken)
 * frontmatter, so a malformed agent file never forces `unclassified`
 * (freeze §1.2). Unmatched ids fall back to `unclassified` (V1 — total
 * function, closed enum never rejects an agent).
 */
function stampRegions(
  agents: UnclassifiedAgent[],
  classifications: Map<string, AgentClassification>,
): AylluAgent[] {
  return agents.map((agent) => {
    const classification = classifications.get(agent.id) ?? { region: "unclassified" as const };
    return classification.cyclePhase === undefined
      ? { ...agent, region: classification.region }
      : { ...agent, region: classification.region, cyclePhase: classification.cyclePhase };
  });
}

/**
 * AC 1 — assembles the full `AylluMap` for `vaultRoot`. `empty` is `true`
 * iff the resolved `agents/` directory does not exist or has zero `.md`
 * files (AC 13) — never derived from `skills`/`commands` being empty.
 */
export async function buildAylluMap(vaultRoot: string): Promise<AylluMap> {
  checkVaultRoot(vaultRoot);

  const agentIdsList = listAgentIds(vaultRoot);
  const skillIdsList = listSkillIds(vaultRoot);
  const commandIdsList = listCommandIds(vaultRoot);
  const agentIdSet = new Set(agentIdsList);
  const skillIdSet = new Set(skillIdsList);

  const agents: UnclassifiedAgent[] = [];
  const rawEdges: AylluEdge[] = [];
  const skillLinkMap = new Map<string, AylluSkillLink>();

  for (const id of agentIdsList) {
    const parsed = parseAgentFile(vaultRoot, id, agentIdSet, skillIdSet);
    agents.push(parsed.agent);
    rawEdges.push(...parsed.rawEdges);
    for (const { skillId, kind } of parsed.skillRefs) {
      addSkillLink(skillLinkMap, id, skillId, kind);
    }
  }

  const skills = skillIdsList.map((id) => parseSkillFile(vaultRoot, id));
  const commands = commandIdsList.map((id) => parseCommandFile(vaultRoot, id, agentIdSet, skillIdSet));

  // S9B — the classifier reads `kuraka.md` RAW text (never agent bodies,
  // freeze §1.4/V2); an unreadable source degrades to `undefined` so every
  // agent falls back to `unclassified` instead of a 500 (freeze §2.1/V3).
  let kurakaRaw: string | undefined;
  try {
    kurakaRaw = readSkillRaw(vaultRoot, "kuraka");
  } catch {
    kurakaRaw = undefined;
  }
  const classifications = classifyAgents(kurakaRaw, agentIdSet);

  const map: AylluMap = {
    generated: new Date().toISOString().slice(0, 10),
    suite: readSuiteVersion(vaultRoot),
    agents: stampRegions(agents, classifications),
    edges: dedupeEdges(rawEdges),
    skills,
    skillLinks: Array.from(skillLinkMap.values()),
    commands,
  };
  if (agentIdsList.length === 0) map.empty = true;
  return map;
}
