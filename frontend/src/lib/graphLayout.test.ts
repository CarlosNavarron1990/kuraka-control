import { describe, expect, it } from "vitest";
import type { AylluMap } from "@kuraka-control/contracts";
import { computeLayout, computeRegionBlocks, filterPositions, layoutBounds } from "./graphLayout.js";
import { AYLLU_MAP_EMPTY_FIXTURE, AYLLU_MAP_FIXTURE } from "../../tests/fixtures/ayllu-map.fixture.js";

/**
 * Builds a synthetic map with `cyclePhaseCount` distinct cycle-region phases
 * (so the cycle region is `cyclePhaseCount` columns wide) plus `skillCount`
 * skills and `commandCount` commands — used by the grid/defect-B and
 * defect-A tests below. Counts are relative to THIS fixture, never the real
 * vault's counts (rules/17 T1.1 — never assert 23/28/14).
 */
function buildWideMap(cyclePhaseCount: number, skillCount: number, commandCount: number): AylluMap {
  return {
    generated: "2026-08-25",
    suite: "test-fixture-wide",
    agents: Array.from({ length: cyclePhaseCount }, (_, index) => ({
      id: `phase-agent-${index}`,
      model: "sonnet",
      skills: [],
      desc: `cycle agent for phase ${index + 1}`,
      region: "cycle" as const,
      cyclePhase: String(index + 1),
    })),
    edges: [],
    skills: Array.from({ length: skillCount }, (_, index) => ({
      id: `skill-${String(index).padStart(2, "0")}`,
      desc: `synthetic skill ${index}`,
      invocable: false,
      fork: false,
    })),
    skillLinks: [],
    commands: Array.from({ length: commandCount }, (_, index) => ({
      id: `command-${String(index).padStart(2, "0")}`,
      desc: `synthetic command ${index}`,
      agents: [],
      skills: [],
    })),
  };
}

describe("computeLayout / computeRegionBlocks (SCHEMA-FROZEN-REQ-20260825-S9B §3)", () => {
  it("B9 is deterministic across repeated calls with the same input", () => {
    expect(computeLayout(AYLLU_MAP_FIXTURE)).toEqual(computeLayout(AYLLU_MAP_FIXTURE));
    expect(computeRegionBlocks(AYLLU_MAP_FIXTURE)).toEqual(computeRegionBlocks(AYLLU_MAP_FIXTURE));
  });

  it("B1 every agent belongs to the region block matching its own `region` field", () => {
    const blocks = computeRegionBlocks(AYLLU_MAP_FIXTURE);
    for (const agent of AYLLU_MAP_FIXTURE.agents) {
      const block = blocks.find((candidate) => candidate.id === agent.region);
      expect(block, `no block for region "${agent.region}"`).toBeDefined();
      expect(block!.memberKeys).toContain(`agent:${agent.id}`);
    }
  });

  it("B1 commands and skills each get their own region block", () => {
    const blocks = computeRegionBlocks(AYLLU_MAP_FIXTURE);
    const commandsBlock = blocks.find((block) => block.id === "commands")!;
    const skillsBlock = blocks.find((block) => block.id === "skills")!;
    for (const command of AYLLU_MAP_FIXTURE.commands) {
      expect(commandsBlock.memberKeys).toContain(`command:${command.id}`);
    }
    for (const skill of AYLLU_MAP_FIXTURE.skills) {
      expect(skillsBlock.memberKeys).toContain(`skill:${skill.id}`);
    }
  });

  it("B9 the unclassified region exists only when the map has an unclassified agent", () => {
    expect(computeRegionBlocks(AYLLU_MAP_FIXTURE).some((block) => block.id === "unclassified")).toBe(true);

    const noneUnclassified: AylluMap = {
      ...AYLLU_MAP_FIXTURE,
      agents: AYLLU_MAP_FIXTURE.agents.filter((agent) => agent.region !== "unclassified"),
    };
    expect(computeRegionBlocks(noneUnclassified).some((block) => block.id === "unclassified")).toBe(false);
  });

  it("B2 cycle columns are ordered ascending by the numeric part of cyclePhase", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const xOf = (id: string) => positions[`agent:${id}`]!.x;
    // po-analyst=1, story-refiner=2, backend-developer=4a — strictly increasing columns.
    expect(xOf("po-analyst")).toBeLessThan(xOf("story-refiner"));
    expect(xOf("story-refiner")).toBeLessThan(xOf("backend-developer"));
  });

  it("B2 agents sharing the same numeric cyclePhase stack in the SAME column, ordered by suffix (4a above 4b)", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const backend = positions["agent:backend-developer"]!; // cyclePhase "4a"
    const frontend = positions["agent:frontend-developer"]!; // cyclePhase "4b"
    expect(backend.x).toBe(frontend.x);
    expect(backend.y).toBeLessThan(frontend.y);
  });

  it("B2 stacking within a column orders by suffix before id, not by id alone", () => {
    const map: AylluMap = {
      generated: "2026-08-25",
      suite: "test-fixture",
      agents: [
        { id: "zzz-agent", model: "sonnet", skills: [], desc: "no suffix", region: "cycle", cyclePhase: "4" },
        { id: "aaa-agent", model: "sonnet", skills: [], desc: "suffix a", region: "cycle", cyclePhase: "4a" },
      ],
      edges: [],
      skills: [],
      skillLinks: [],
      commands: [],
    };
    const positions = computeLayout(map);
    // Same numeric part (4): suffix "" sorts before suffix "a", so
    // zzz-agent (no suffix) stacks ABOVE aaa-agent ("a") despite the
    // reverse alphabetical id order — proves the comparator uses suffix
    // before id, not id alone.
    expect(positions["agent:zzz-agent"]!.x).toBe(positions["agent:aaa-agent"]!.x);
    expect(positions["agent:zzz-agent"]!.y).toBeLessThan(positions["agent:aaa-agent"]!.y);
  });

  it("B2 cycle agents without a parseable cyclePhase land in one trailing column, ordered by id", () => {
    const map: AylluMap = {
      generated: "2026-08-25",
      suite: "test-fixture",
      agents: [
        { id: "zeta", model: "sonnet", skills: [], desc: "unphased", region: "cycle" },
        { id: "alpha", model: "sonnet", skills: [], desc: "unphased", region: "cycle" },
        { id: "phased", model: "sonnet", skills: [], desc: "phased", region: "cycle", cyclePhase: "1" },
      ],
      edges: [],
      skills: [],
      skillLinks: [],
      commands: [],
    };
    const positions = computeLayout(map);
    expect(positions["agent:zeta"]!.x).toBeGreaterThan(positions["agent:phased"]!.x);
    expect(positions["agent:zeta"]!.x).toBe(positions["agent:alpha"]!.x);
    expect(positions["agent:alpha"]!.y).toBeLessThan(positions["agent:zeta"]!.y);
  });

  it("B1 an empty map returns an empty position map and no region blocks, without throwing", () => {
    expect(() => computeLayout(AYLLU_MAP_EMPTY_FIXTURE)).not.toThrow();
    expect(computeLayout(AYLLU_MAP_EMPTY_FIXTURE)).toEqual({});
    expect(computeRegionBlocks(AYLLU_MAP_EMPTY_FIXTURE)).toEqual([]);
  });

  it("computeLayout's own output is never the object a consumer mutates (unchanged from S9)", () => {
    const first = computeLayout(AYLLU_MAP_FIXTURE);
    const firstAgentKey = `agent:${AYLLU_MAP_FIXTURE.agents[0]!.id}`;
    const originalPosition = { ...first[firstAgentKey]! };

    // Simulate a drag update mutating the CONSUMER's own copy, never
    // computeLayout's returned object itself.
    const consumerCopy = { ...first };
    consumerCopy[firstAgentKey] = { x: 9999, y: 9999 };

    const second = computeLayout(AYLLU_MAP_FIXTURE);
    expect(second[firstAgentKey]).toEqual(originalPosition);
  });
});

describe("layoutBounds (D5 — feeds GraphCanvas's fitScale)", () => {
  it("returns {0,0} for an empty position map", () => {
    expect(layoutBounds({})).toEqual({ width: 0, height: 0 });
  });

  it("covers every positioned node — never smaller than any node's own extent", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const bounds = layoutBounds(positions);
    for (const key of Object.keys(positions)) {
      const position = positions[key]!;
      expect(bounds.width).toBeGreaterThanOrEqual(position.x);
      expect(bounds.height).toBeGreaterThanOrEqual(position.y);
    }
  });
});

describe("skills/commands grid layout (Phase 6.8 smoke fix, defect B — never a single column)", () => {
  it("spreads skills across more than one column once the cycle region is wide enough to fit them", () => {
    const map = buildWideMap(6, 12, 4);
    const positions = computeLayout(map);
    const skillsBlock = computeRegionBlocks(map).find((block) => block.id === "skills")!;

    const skillXs = new Set(skillsBlock.memberKeys.map((key) => positions[key]!.x));
    expect(skillXs.size).toBeGreaterThan(1);
  });

  it("spreads commands across more than one column under the same condition", () => {
    const map = buildWideMap(6, 4, 10);
    const positions = computeLayout(map);
    const commandsBlock = computeRegionBlocks(map).find((block) => block.id === "commands")!;

    const commandXs = new Set(commandsBlock.memberKeys.map((key) => positions[key]!.x));
    expect(commandXs.size).toBeGreaterThan(1);
  });

  it("a grid-laid-out region is never wider than the cycle region that sized it", () => {
    const map = buildWideMap(5, 20, 15);
    const blocks = computeRegionBlocks(map);
    const cycleBlock = blocks.find((block) => block.id === "cycle")!;
    const skillsBlock = blocks.find((block) => block.id === "skills")!;
    const commandsBlock = blocks.find((block) => block.id === "commands")!;

    expect(skillsBlock.rect.width).toBeLessThanOrEqual(cycleBlock.rect.width);
    expect(commandsBlock.rect.width).toBeLessThanOrEqual(cycleBlock.rect.width);
  });

  it("using the grid produces fewer rows (shorter region) than a single column would for the same item count", () => {
    const map = buildWideMap(6, 12, 0);
    const positions = computeLayout(map);
    const skillsBlock = computeRegionBlocks(map).find((block) => block.id === "skills")!;

    const rowCount = new Set(skillsBlock.memberKeys.map((key) => positions[key]!.y)).size;
    expect(rowCount).toBeLessThan(skillsBlock.memberKeys.length);
  });

  it("a single skill/command still renders in one column (grid math degrades gracefully at n=1)", () => {
    const map = buildWideMap(6, 1, 1);
    const blocks = computeRegionBlocks(map);
    const skillsBlock = blocks.find((block) => block.id === "skills")!;
    const commandsBlock = blocks.find((block) => block.id === "commands")!;

    expect(skillsBlock.memberKeys.length).toBe(1);
    expect(commandsBlock.memberKeys.length).toBe(1);
  });

  it("stays deterministic — same input, same grid (unchanged determinism guarantee)", () => {
    const map = buildWideMap(6, 12, 8);
    expect(computeLayout(map)).toEqual(computeLayout(map));
    expect(computeRegionBlocks(map)).toEqual(computeRegionBlocks(map));
  });
});

describe("filterPositions (Phase 6.8 smoke fix, defect A — fitScale ignores hidden regions)", () => {
  it("keeps only the given keys, dropping everything else", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const someKey = Object.keys(positions)[0]!;
    const filtered = filterPositions(positions, [someKey]);

    expect(Object.keys(filtered)).toEqual([someKey]);
    expect(filtered[someKey]).toEqual(positions[someKey]);
  });

  it("returns an empty map when visibleKeys is empty, without throwing", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    expect(() => filterPositions(positions, [])).not.toThrow();
    expect(filterPositions(positions, [])).toEqual({});
  });

  it("never mutates the input position map", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const snapshot = { ...positions };
    filterPositions(positions, Object.keys(positions).slice(0, 1));
    expect(positions).toEqual(snapshot);
  });

  it("hiding a region's keys shrinks layoutBounds relative to the full-map bounds", () => {
    const map = buildWideMap(6, 20, 4);
    const positions = computeLayout(map);
    const fullBounds = layoutBounds(positions);

    const visibleKeys = computeRegionBlocks(map)
      .filter((block) => block.id !== "skills")
      .flatMap((block) => block.memberKeys);
    const visibleBounds = layoutBounds(filterPositions(positions, visibleKeys));

    expect(visibleBounds.height).toBeLessThan(fullBounds.height);
  });
});
