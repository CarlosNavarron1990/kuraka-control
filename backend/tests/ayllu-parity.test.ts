/**
 * Projection parity — `buildAylluMap(realVaultRoot)` (TS) vs
 * `python3 <vault>/kuraka-map.py` (reference), per freeze section 5 (D4).
 * Environment-guarded: skipped (visibly, in test output) when the real
 * vault or `python3` is unavailable. Read-only on both sides — the only
 * spawn in this cycle is this guarded parity test, arg-array
 * `execFileSync`, never a shell string (D1, one-writer/one-spawner).
 *
 * Never hardcodes 23/28/14 — every assertion compares the two live
 * outputs to each other, whatever today's counts are.
 *
 * SCHEMA-FROZEN-REQ-20260825-S9B §2.3 (V5): `region`/`cyclePhase` are
 * app-only fields with NO counterpart in `kuraka-map.py` — the reference's
 * `PythonMap.agents` type only ever declared `{ id: string }`, and every
 * parity assertion below compares SETS of ids, counts, edges, skillLinks
 * pair-sets, and `suite`. No app-only field enters a parity assertion,
 * ever; adding `region`/`cyclePhase` to `AylluAgent` cannot break this file.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { AylluEdge } from "@kuraka-control/contracts";
import { buildAylluMap } from "../src/services/ayllu-map.js";

/**
 * FIX 4 — a test-local reimplementation of the dedupe/self-loop-exclusion
 * projection, deliberately NOT importing the production `dedupeEdges`.
 * Freeze §5 wants the reference-side projection isolated: if production
 * `dedupeEdges` had a bug (e.g. wrongly dropping a class of edges), both
 * sides would apply it identically and parity would stay green over an
 * actually-broken transformation. This asymmetry — TS side calls
 * production code, reference side calls this — is the entire point.
 */
function pairDedupe(rawEdges: AylluEdge[]): AylluEdge[] {
  const seen = new Set<string>();
  return rawEdges.filter((e) => {
    if (e.from === e.to) return false;
    const key = `${e.from}\x00${e.to}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const DEFAULT_VAULT = "/Users/xmn/Documents/Agentes/AgentesTrabajos/kuraka";
const realVaultRoot = path.resolve(process.env.KURAKA_VAULT ?? DEFAULT_VAULT);
const mapScript = path.join(realVaultRoot, "kuraka-map.py");

function isPythonAvailable(): boolean {
  try {
    execFileSync("python3", ["--version"]);
    return true;
  } catch {
    return false;
  }
}

const vaultExists = fs.existsSync(realVaultRoot) && fs.existsSync(mapScript);
const pythonAvailable = isPythonAvailable();
const guardOk = vaultExists && pythonAvailable;

if (!guardOk) {
  // eslint-disable-next-line no-console
  console.log(
    `[ayllu-parity] SKIPPED — vaultExists=${vaultExists} pythonAvailable=${pythonAvailable} (real vault or python3 unavailable)`,
  );
}

interface PythonSkillLink {
  agent: string;
  skill: string;
  kind: "preloaded" | "uses";
}
interface PythonEdge {
  from: string;
  to: string;
  src?: string;
  label?: string;
}
interface PythonMap {
  suite: string;
  agents: Array<{ id: string }>;
  edges: PythonEdge[];
  skills: Array<{ id: string }>;
  skillLinks: PythonSkillLink[];
  commands: Array<{ id: string }>;
}

function toPairKey(from: string, to: string): string {
  return `${from} ${to}`;
}

/**
 * Isolated projection helper (test-plan section E design): maps the
 * reference's `{skill, agent, kind}` shape into pair-keyed groups so the
 * blast radius of any future schema change stays confined to this
 * function.
 */
function groupPythonSkillLinksByPair(links: PythonSkillLink[]): Map<string, PythonSkillLink[]> {
  const byPair = new Map<string, PythonSkillLink[]>();
  for (const link of links) {
    const key = toPairKey(link.agent, link.skill);
    const existing = byPair.get(key) ?? [];
    existing.push(link);
    byPair.set(key, existing);
  }
  return byPair;
}

describe.skipIf(!guardOk)("ayllu-parity — TS builder vs Python reference (AC 24, freeze D4)", () => {
  it("S2.43 — agent id set equality", async () => {
    const tsMap = await buildAylluMap(realVaultRoot);
    const pyMap = JSON.parse(execFileSync("python3", [mapScript]).toString("utf-8")) as PythonMap;

    const tsIds = new Set(tsMap.agents.map((a) => a.id));
    const pyIds = new Set(pyMap.agents.map((a) => a.id));

    expect(tsIds).toEqual(pyIds);
  });

  it("S2.44 — skill/command id sets, counts, edges (filtered+deduped), skillLinks pair-set + kind, suite", async () => {
    const tsMap = await buildAylluMap(realVaultRoot);
    const pyMap = JSON.parse(execFileSync("python3", [mapScript]).toString("utf-8")) as PythonMap;

    // Skill / command id sets + counts.
    expect(new Set(tsMap.skills.map((s) => s.id))).toEqual(new Set(pyMap.skills.map((s) => s.id)));
    expect(new Set(tsMap.commands.map((c) => c.id))).toEqual(new Set(pyMap.commands.map((c) => c.id)));
    expect(tsMap.agents.length).toBe(pyMap.agents.length);
    expect(tsMap.skills.length).toBe(pyMap.skills.length);
    expect(tsMap.commands.length).toBe(pyMap.commands.length);

    // Agent edges — TS pair set equals the reference pair set filtered to
    // src !== "auto", both sides symmetric-deduped + self-loops dropped
    // (equality-after-filter, never subset — freeze section 5).
    const pyFilteredEdges: AylluEdge[] = pyMap.edges
      .filter((e) => e.src !== "auto")
      .map((e) => ({ from: e.from, to: e.to }));
    const pyDeduped = pairDedupe(pyFilteredEdges);
    const tsPairSet = new Set(tsMap.edges.map((e) => toPairKey(e.from, e.to)));
    const pyPairSet = new Set(pyDeduped.map((e) => toPairKey(e.from, e.to)));
    expect(tsPairSet).toEqual(pyPairSet);

    // skillLinks — (agent, skill) pair-set equality; kind equality only
    // where the reference emits exactly one link for that pair (where it
    // emits both kinds, TS's preloaded-wins projection is accepted).
    const tsByPair = new Map(tsMap.skillLinks.map((l) => [toPairKey(l.agent, l.skill), l.kind]));
    const pyByPair = groupPythonSkillLinksByPair(pyMap.skillLinks);

    expect(new Set(tsByPair.keys())).toEqual(new Set(pyByPair.keys()));
    for (const [pairKey, pyLinks] of pyByPair) {
      if (pyLinks.length === 1) {
        expect(tsByPair.get(pairKey)).toBe(pyLinks[0]?.kind);
      }
    }

    // suite — both read SUITE-VERSION.
    expect(tsMap.suite).toBe(pyMap.suite);
  });
});

/**
 * S9B-sentinel (freeze §2.2) — a locator/header drift in `kuraka.md` is a
 * SILENT per-source degradation to `unclassified` (V4): the runtime never
 * 500s, so nothing forces a human to notice a renamed table header. This
 * guarded test is the noisy backstop: it runs the real classifier against
 * the real vault and asserts (relative counts only, never 23/12/3/7 —
 * V12) that all three table-derived sources still parse at least one
 * agent each. If a future suite version renames a header this test turns
 * red in the next gate, instead of degrading silently in the UI.
 */
describe.skipIf(!guardOk)("S9B-sentinel — kuraka.md classification sources still parse (freeze §2.2)", () => {
  it("real vault yields at least one agent in each of cycle / entry / on-demand", async () => {
    const tsMap = await buildAylluMap(realVaultRoot);

    const byRegion = new Map<string, number>();
    for (const agent of tsMap.agents) {
      byRegion.set(agent.region, (byRegion.get(agent.region) ?? 0) + 1);
    }

    expect(byRegion.get("cycle") ?? 0).toBeGreaterThanOrEqual(1);
    expect(byRegion.get("entry") ?? 0).toBeGreaterThanOrEqual(1);
    expect(byRegion.get("on-demand") ?? 0).toBeGreaterThanOrEqual(1);
  });
});
