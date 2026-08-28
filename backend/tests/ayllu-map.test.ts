/**
 * `ayllu-map` service — parser mechanism (AC 3-14), against the pure
 * exported helpers directly and against disposable fixture vaults
 * (`fs.mkdtempSync`, realpath-resolved; never the real vault). The
 * committed static fixture at `backend/tests/fixtures/vault/` covers the
 * safe-default / broken-ref / command-ref cases (AC 10-12, 20).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildAylluMap, normalizeListField, normalizeSkills } from "../src/services/ayllu-map.js";

const STATIC_FIXTURE_ROOT = path.join(import.meta.dirname, "fixtures", "vault");

function mkVault(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ayllu-map-"));
  return fs.realpathSync(dir);
}

function writeMd(vaultRoot: string, kindDir: string, id: string, content: string): void {
  fs.mkdirSync(path.join(vaultRoot, kindDir), { recursive: true });
  fs.writeFileSync(path.join(vaultRoot, kindDir, `${id}.md`), content);
}

describe("normalizeListField (AC 4)", () => {
  it("S2.3 — array joins with comma-space", () => {
    expect(normalizeListField(["a", "b"])).toBe("a, b");
  });

  it("S2.4 — string passes through unchanged", () => {
    expect(normalizeListField("Read, Write")).toBe("Read, Write");
  });

  it("S2.5 — missing/undefined stays undefined (never '' or null)", () => {
    expect(normalizeListField(undefined)).toBeUndefined();
    expect(normalizeListField(null)).toBeUndefined();
  });
});

describe("normalizeSkills (AC 5)", () => {
  it("S2.6 — real array mapped to strings", () => {
    expect(normalizeSkills(["a", "b"])).toEqual(["a", "b"]);
  });

  it("S2.7 — bracket-string fallback", () => {
    expect(normalizeSkills("[a, b]")).toEqual(["a", "b"]);
  });

  it("S2.8 — missing value defaults to [] (never undefined)", () => {
    expect(normalizeSkills(undefined)).toEqual([]);
  });
});

describe("edge extraction, dedupe, self-loop exclusion (AC 6-8, S2.9-12)", () => {
  it("Receives-from + Delivers-to markers for the same pair dedupe to one edge; a self-referencing marker is dropped", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "agent-a",
      "---\nname: agent-a\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Receives from:** `agent-b`\n",
    );
    writeMd(
      vaultRoot,
      "agents",
      "agent-b",
      "---\nname: agent-b\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Delivers to:** `agent-a`\n",
    );
    writeMd(
      vaultRoot,
      "agents",
      "agent-self",
      "---\nname: agent-self\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Receives from:** `agent-self`\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.edges).toEqual([{ from: "agent-b", to: "agent-a" }]);

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  /**
   * PHASE 6 COVERAGE FIX — isolates S2.9 and S2.10. The test above pairs a
   * "Receives from" marker on one agent with a "Delivers to" marker on
   * another agent referencing the SAME pair, so both extraction paths
   * (ayllu-map.ts:153 and :154) independently produce the identical
   * {from:"agent-b",to:"agent-a"} edge. If either `marker(body, "...")`
   * call were completely broken (wrong label string, swapped call site),
   * the surviving direction alone still yields that one edge after dedupe
   * — the combined test cannot tell "both directions work" from "only one
   * does." These two tests use a target agent with NO reciprocal marker,
   * so each direction is the ONLY possible source of its edge.
   */
  it("S2.9 (isolated) — 'Receives from' alone produces {from: referenced, to: self} with no reciprocal marker on the other side", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "recv-only",
      "---\nname: recv-only\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Receives from:** `recv-target`\n",
    );
    writeMd(
      vaultRoot,
      "agents",
      "recv-target",
      "---\nname: recv-target\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nno markers here\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.edges).toEqual([{ from: "recv-target", to: "recv-only" }]);

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("S2.10 (isolated) — 'Delivers to' alone produces {from: self, to: referenced} with no reciprocal marker on the other side", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "deliver-only",
      "---\nname: deliver-only\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Delivers to:** `deliver-target`\n",
    );
    writeMd(
      vaultRoot,
      "agents",
      "deliver-target",
      "---\nname: deliver-target\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nno markers here\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.edges).toEqual([{ from: "deliver-only", to: "deliver-target" }]);

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("phase extraction (AC 9, S2.13-15)", () => {
  it("S2.13 — a single **Phase:** marker is used verbatim", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "phase-single",
      "---\nname: phase-single\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Phase:** 4\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.find((a) => a.id === "phase-single")?.phase).toBe("4");

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("S2.14 — multiple ### Phase N headers combine into 'Phases N + M'", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "phase-multi",
      "---\nname: phase-multi\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n### Phase 1\n\ncontent\n\n### Phase 2.5\n\ncontent\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.find((a) => a.id === "phase-multi")?.phase).toBe("Phases 1 + 2.5");

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("S2.15 — fallback priority Phase -> Phases -> Invoked -> Trigger -> Mode when the primary marker is absent", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "phase-fallback",
      "---\nname: phase-fallback\ndescription: x\nmodel: sonnet\nskills: []\n---\n\n**Trigger:** invoked on demand\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.find((a) => a.id === "phase-fallback")?.phase).toBe("invoked on demand");

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("malformed frontmatter degrades to a minimal node (FIX 1)", () => {
  it("one file with unparsable YAML frontmatter does not abort the build; both agents appear, the healthy one keeps its fields", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "agent-healthy",
      "---\nname: agent-healthy\ndescription: healthy agent\nmodel: sonnet\nskills: []\n---\n\n**Phase:** 4\n",
    );
    writeMd(vaultRoot, "agents", "agent-bad-yaml", "---\nname: bad\nfoo: [unclosed\n---\n\nbody\n");

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.map((a) => a.id).sort()).toEqual(["agent-bad-yaml", "agent-healthy"]);
    const healthy = map.agents.find((a) => a.id === "agent-healthy");
    expect(healthy).toMatchObject({ id: "agent-healthy", model: "sonnet", desc: "healthy agent", phase: "4" });
    const bad = map.agents.find((a) => a.id === "agent-bad-yaml");
    expect(bad).toMatchObject({ id: "agent-bad-yaml", model: "", desc: "", skills: [] });

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("static fixture vault — safe defaults, broken refs, command refs (AC 10-12, S2.16-17, S2.20)", () => {
  it("S2.16 — agent-no-markers.md yields a node, frontmatter skills, and ZERO edges sourced from it, never a throw", async () => {
    const map = await buildAylluMap(STATIC_FIXTURE_ROOT);

    const node = map.agents.find((a) => a.id === "agent-no-markers");
    expect(node).toBeDefined();
    expect(node?.skills).toEqual([]);
    expect(map.edges.some((e) => e.from === "agent-no-markers")).toBe(false);
  });

  it("S2.17 — a marker referencing a nonexistent agent id is silently excluded, no dangling edge, no throw", async () => {
    const map = await buildAylluMap(STATIC_FIXTURE_ROOT);

    expect(map.agents.some((a) => a.id === "agent-broken-ref")).toBe(true);
    expect(
      map.edges.some((e) => e.from === "agent-that-does-not-exist" || e.to === "agent-that-does-not-exist"),
    ).toBe(false);
  });

  it("S2.20 — command agents/skills are computed via refs(body, ...) against the live id universes", async () => {
    const map = await buildAylluMap(STATIC_FIXTURE_ROOT);

    const command = map.commands.find((c) => c.id === "fixture-command");
    expect(command).toEqual({
      id: "fixture-command",
      desc: "Minimal fixture command, body backtick-references agent-with-markers and fixture-skill.",
      agents: ["agent-with-markers"],
      skills: ["fixture-skill"],
    });
  });
});

describe("skill frontmatter parsing (AC 12, S2.18-19)", () => {
  it("invocable defaults true when user-invocable is absent; false for a bool or string 'false'; fork iff context: fork", async () => {
    const vaultRoot = mkVault();
    writeMd(vaultRoot, "skills", "skill-default", "---\nname: skill-default\ndescription: x\n---\n\nbody\n");
    writeMd(
      vaultRoot,
      "skills",
      "skill-explicit-false",
      "---\nname: skill-explicit-false\ndescription: x\nuser-invocable: false\n---\n\nbody\n",
    );
    writeMd(
      vaultRoot,
      "skills",
      "skill-string-false",
      '---\nname: skill-string-false\ndescription: x\nuser-invocable: "false"\n---\n\nbody\n',
    );
    writeMd(vaultRoot, "skills", "skill-fork", "---\nname: skill-fork\ndescription: x\ncontext: fork\n---\n\nbody\n");

    const map = await buildAylluMap(vaultRoot);
    const byId = (id: string) => map.skills.find((s) => s.id === id);

    expect(byId("skill-default")).toMatchObject({ invocable: true, fork: false });
    expect(byId("skill-explicit-false")).toMatchObject({ invocable: false });
    expect(byId("skill-string-false")).toMatchObject({ invocable: false });
    expect(byId("skill-fork")).toMatchObject({ fork: true, invocable: true });

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("empty semantics (AC 13, S2.21-22)", () => {
  it("S2.21 — agents dir present with zero .md files -> empty: true", async () => {
    const vaultRoot = mkVault();
    fs.mkdirSync(path.join(vaultRoot, "agents"), { recursive: true });

    const map = await buildAylluMap(vaultRoot);

    expect(map.empty).toBe(true);
    expect(map.agents).toEqual([]);

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("S2.22 — agents non-empty, skills/commands empty -> empty is NOT derived from them", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "solo-agent",
      "---\nname: solo-agent\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n",
    );
    fs.mkdirSync(path.join(vaultRoot, "skills"), { recursive: true });
    fs.mkdirSync(path.join(vaultRoot, "commands"), { recursive: true });

    const map = await buildAylluMap(vaultRoot);

    expect(map.empty).toBeFalsy();
    expect(map.skills).toEqual([]);
    expect(map.commands).toEqual([]);

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("region/cyclePhase stamping (S9B, SCHEMA-FROZEN-REQ-20260825-S9B §1.2)", () => {
  it("an agent matched in kuraka.md's Phase-Map table gets its region + cyclePhase stamped", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "story-refiner",
      "---\nname: story-refiner\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n",
    );
    writeMd(
      vaultRoot,
      "skills",
      "kuraka",
      "## Phase-Agent-Skill Map\n\n| Phase | Agent | Skill | Gate |\n|---|---|---|---|\n| 2. Story Refinement | `story-refiner` | `refine-stories` | User approves |\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.find((a) => a.id === "story-refiner")).toMatchObject({
      region: "cycle",
      cyclePhase: "2",
    });

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("an agent absent from every kuraka.md table falls back to region 'unclassified' with no cyclePhase", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "ghost-agent",
      "---\nname: ghost-agent\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n",
    );
    writeMd(vaultRoot, "skills", "kuraka", "## Phase-Agent-Skill Map\n\n| Phase | Agent | Skill | Gate |\n|---|---|---|---|\n");

    const map = await buildAylluMap(vaultRoot);

    const ghost = map.agents.find((a) => a.id === "ghost-agent");
    expect(ghost?.region).toBe("unclassified");
    expect(ghost?.cyclePhase).toBeUndefined();

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("kuraka.md missing entirely -> every agent falls back to 'unclassified', 200-shaped map, never a throw (freeze §2.1/V3)", async () => {
    const vaultRoot = mkVault();
    writeMd(
      vaultRoot,
      "agents",
      "solo-agent",
      "---\nname: solo-agent\ndescription: x\nmodel: sonnet\nskills: []\n---\n\nbody\n",
    );
    // Deliberately no skills/kuraka.md written.

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.find((a) => a.id === "solo-agent")?.region).toBe("unclassified");

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("a malformed-frontmatter (degraded) agent still gets classified from kuraka.md's tables, not forced to 'unclassified'", async () => {
    const vaultRoot = mkVault();
    writeMd(vaultRoot, "agents", "agent-bad-yaml", "---\nname: bad\nfoo: [unclosed\n---\n\nbody\n");
    writeMd(
      vaultRoot,
      "skills",
      "kuraka",
      "## Phase-Agent-Skill Map\n\n| Phase | Agent | Skill | Gate |\n|---|---|---|---|\n| 3. Architect Review | `agent-bad-yaml` | `review-stories` | No BLOCKERS |\n",
    );

    const map = await buildAylluMap(vaultRoot);

    expect(map.agents.find((a) => a.id === "agent-bad-yaml")).toMatchObject({
      region: "cycle",
      cyclePhase: "3",
      model: "", // still degraded on its OWN fields — classification is independent
    });

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("no-raw guarantee (AC 14, S2.23)", () => {
  it("the assembled map never carries a 'raw' field, even with non-trivial bodies mentioning 'raw' in prose", async () => {
    const map = await buildAylluMap(STATIC_FIXTURE_ROOT);

    expect(JSON.stringify(map).includes('"raw"')).toBe(false);
  });
});
