/**
 * Ayllu region classifier (S9B) — pure: no `fs`, no `env`, no `spawn`.
 * Reads the RAW text of `skills/kuraka.md` (the source `kuraka mount`
 * installs) and sorts each known agent id into a closed-vocabulary region
 * by locating markdown tables/paragraphs BY HEADER NAME, never by line
 * number (SCHEMA-FROZEN-REQ-20260825-S9B §1.3 — locators drift with the
 * suite version; header names are the contract).
 *
 * Structural invariant (V2, freeze §1.4): this function does not receive
 * agent BODIES — only the raw `kuraka.md` text and the agent id universe —
 * so the per-agent `**Phase:**` body marker can never leak into `region`/
 * `cyclePhase`. That is enforced by this signature, not by ordering rules.
 */
import type { AylluRegion } from "@kuraka-control/contracts";
import { refs } from "./ayllu-map.js";

export interface AgentClassification {
  region: AylluRegion;
  cyclePhase?: string;
}

const LOCATOR_PHASE_MAP = /^## Phase-Agent-Skill Map/m;
const LOCATOR_CONDITIONAL = /^### Conditional agents/m;
const LOCATOR_ON_DEMAND = /^### On-demand agents/m;
const LOCATOR_ENTRY = /^Entry agents/m;

/** A markdown table's cells, header row first, `---` separator discarded. */
interface ParsedTable {
  header: string[];
  rows: string[][];
}

/** `"| a | b |"` -> `["a", "b"]` — strips only the leading/trailing pipe. */
function splitCells(line: string): string[] {
  const trimmed = line.trim();
  const withoutEdges = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  return withoutEdges.split("|").map((cell) => cell.trim());
}

/**
 * From `locator`'s match, scans forward for the first contiguous block of
 * `|`-prefixed lines (freeze §1.3 step 1). Any non-table `#` heading hit
 * first means this source has no table right after it — returns
 * `undefined` (freeze §2.1: "un locator no matchea" also covers this case).
 */
function tableAfter(raw: string, locator: RegExp): ParsedTable | undefined {
  const match = locator.exec(raw);
  if (!match) return undefined;

  const afterLocatorLine = raw.indexOf("\n", match.index);
  const rest = afterLocatorLine === -1 ? "" : raw.slice(afterLocatorLine + 1);
  const lines = rest.split("\n");

  let i = 0;
  while (i < lines.length && !lines[i]!.trim().startsWith("|")) {
    if (/^#{1,6}\s/.test(lines[i]!)) return undefined;
    i++;
  }
  if (i >= lines.length) return undefined;

  const header = splitCells(lines[i]!);
  const rows: string[][] = [];
  for (let j = i + 2; j < lines.length && lines[j]!.trim().startsWith("|"); j++) {
    rows.push(splitCells(lines[j]!));
  }
  return { header, rows };
}

/** The paragraph starting at `locator`'s line, up to the first blank line. */
function paragraphAfter(raw: string, locator: RegExp): string | undefined {
  const match = locator.exec(raw);
  if (!match) return undefined;

  const lines = raw.slice(match.index).split("\n");
  const paragraph: string[] = [];
  for (const line of lines) {
    if (line.trim() === "") break;
    paragraph.push(line);
  }
  return paragraph.join("\n");
}

/** `"4a. Backend Impl"` -> `"4a"`; `"5 (sub)"` -> `"5"`; no match -> `undefined`. */
function extractPhaseToken(cellText: string): string | undefined {
  const match = /^(\d+(?:\.\d+)?)([ab])?/.exec(cellText.trim());
  if (!match) return undefined;
  return `${match[1]}${match[2] ?? ""}`;
}

/**
 * Classifies every agent in `agentIds` by parsing `kurakaRaw`'s tables.
 * `kurakaRaw === undefined` (source unreadable, freeze §2.1) yields an
 * empty map — every caller falls back to `unclassified` (V1, V3).
 *
 * Precedence is structural (D2, freeze §1.4): Phase-Map > Conditional >
 * Entry > On-demand, first match wins; the caller never re-orders it.
 */
export function classifyAgents(
  kurakaRaw: string | undefined,
  agentIds: Set<string>,
): Map<string, AgentClassification> {
  const result = new Map<string, AgentClassification>();
  if (!kurakaRaw) return result;

  const assign = (id: string, region: AylluRegion, cyclePhase?: string): void => {
    if (result.has(id)) return; // first-wins (D2)
    result.set(id, cyclePhase === undefined ? { region } : { region, cyclePhase });
  };

  const classifyCycleTable = (locator: RegExp): void => {
    const table = tableAfter(kurakaRaw, locator);
    if (!table) return;
    const agentIdx = table.header.indexOf("Agent");
    if (agentIdx === -1) return;
    const phaseIdx = table.header.indexOf("Phase");
    for (const row of table.rows) {
      const ids = refs(row[agentIdx] ?? "", agentIds);
      const cyclePhase = phaseIdx === -1 ? undefined : extractPhaseToken(row[phaseIdx] ?? "");
      for (const id of ids) assign(id, "cycle", cyclePhase);
    }
  };

  classifyCycleTable(LOCATOR_PHASE_MAP);
  classifyCycleTable(LOCATOR_CONDITIONAL);

  const entryParagraph = paragraphAfter(kurakaRaw, LOCATOR_ENTRY);
  if (entryParagraph) {
    for (const id of refs(entryParagraph, agentIds)) assign(id, "entry");
  }

  const onDemandTable = tableAfter(kurakaRaw, LOCATOR_ON_DEMAND);
  if (onDemandTable) {
    const agentIdx = onDemandTable.header.indexOf("Agent");
    if (agentIdx !== -1) {
      for (const row of onDemandTable.rows) {
        for (const id of refs(row[agentIdx] ?? "", agentIds)) assign(id, "on-demand");
      }
    }
  }

  return result;
}
