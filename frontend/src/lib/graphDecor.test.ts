import { describe, expect, it } from "vitest";
import type { AylluAgent, AylluMap } from "@kuraka-control/contracts";
import {
  buildAgentAriaLabel,
  deriveAgentDecor,
  deriveFaseTxt,
  NODE_DIMENSIONS,
  tierClass,
  type AgentNodeDecor,
} from "./graphDecor.js";

function agent(overrides: Partial<AylluAgent> = {}): AylluAgent {
  return {
    id: "fixture-agent",
    model: "sonnet",
    skills: [],
    desc: "fixture agent",
    region: "cycle",
    ...overrides,
  };
}

function mapWith(agents: AylluAgent[], skillLinks: AylluMap["skillLinks"] = []): AylluMap {
  return {
    generated: "2026-08-29",
    suite: "test-fixture",
    agents,
    edges: [],
    skills: [],
    skillLinks,
    commands: [],
  };
}

describe("tierClass (freeze §1.1 — I1: unknown model never defaults to a tier)", () => {
  it.each([
    ["fable", "t-fable"],
    ["opus", "t-opus"],
    ["sonnet", "t-sonnet"],
    ["haiku", "t-haiku"],
    [" Sonnet ", "t-sonnet"],
  ])("%s -> %s", (model, expected) => {
    expect(tierClass(model)).toBe(expected);
  });

  it("an unrecognized model returns null, NEVER defaults to opus", () => {
    expect(tierClass("gpt-5")).toBeNull();
  });
});

describe("NODE_DIMENSIONS (freeze §3.1)", () => {
  it("matches the frozen box size per kind", () => {
    expect(NODE_DIMENSIONS.agent).toEqual({ width: 200, height: 96 });
    expect(NODE_DIMENSIONS.skill).toEqual({ width: 150, height: 28 });
    expect(NODE_DIMENSIONS.command).toEqual({ width: 150, height: 56 });
  });
});

describe("deriveFaseTxt (freeze §3.3 — same text as the visual .sub line)", () => {
  it("uses cyclePhase when present", () => {
    expect(deriveFaseTxt(agent({ region: "cycle", cyclePhase: "4a" }))).toBe("4a");
  });

  it.each([
    ["cycle", "ciclo"],
    ["entry", "entrada"],
    ["on-demand", "on-demand"],
    ["unclassified", "sin clasificar"],
  ] as const)("falls back to the region label for %s -> %s", (region, expected) => {
    expect(deriveFaseTxt(agent({ region, cyclePhase: undefined }))).toBe(expected);
  });
});

describe("deriveAgentDecor (freeze §3.2 — I2: absent/blank optionals never lie)", () => {
  it("a fixture WITH every optional field populates every decor field", () => {
    const a = agent({
      id: "po-analyst",
      model: "fable",
      maxTurns: 30,
      disallowed: "Write, Edit",
      memory: "some memory notes",
      cyclePhase: "1",
    });
    const map = mapWith(
      [a],
      [
        { agent: "po-analyst", skill: "analyze-requirement", kind: "preloaded" },
        { agent: "po-analyst", skill: "gap-analysis", kind: "preloaded" },
        { agent: "po-analyst", skill: "unrelated-uses", kind: "uses" },
      ],
    );
    expect(deriveAgentDecor(a, map)).toEqual({
      model: "fable",
      cyclePhase: "1",
      preloadedSkills: ["analyze-requirement", "gap-analysis"],
      maxTurns: 30,
      canWrite: false,
      hasMemory: true,
    });
  });

  it("a fixture with every optional ABSENT: canWrite defaults true, hasMemory defaults false", () => {
    const a = agent({ id: "claude", model: "sonnet", region: "on-demand" });
    const decor = deriveAgentDecor(a, mapWith([a]));
    expect(decor.canWrite).toBe(true);
    expect(decor.hasMemory).toBe(false);
    expect(decor.maxTurns).toBeUndefined();
    expect(decor.preloadedSkills).toEqual([]);
  });

  it("a BLANK memory string does not count as having memory (E2)", () => {
    const a = agent({ memory: "   " });
    expect(deriveAgentDecor(a, mapWith([a])).hasMemory).toBe(false);
  });

  it("a disallowed list WITHOUT Write leaves canWrite true", () => {
    const a = agent({ disallowed: "Bash, WebFetch" });
    expect(deriveAgentDecor(a, mapWith([a])).canWrite).toBe(true);
  });

  it("only 'preloaded' skillLinks for THIS agent are counted, in map order", () => {
    const a = agent({ id: "backend-developer" });
    const other = agent({ id: "frontend-developer" });
    const map = mapWith(
      [a, other],
      [
        { agent: "frontend-developer", skill: "implement-story", kind: "preloaded" },
        { agent: "backend-developer", skill: "generate-endpoint-tests", kind: "preloaded" },
        { agent: "backend-developer", skill: "implement-story", kind: "uses" },
      ],
    );
    expect(deriveAgentDecor(a, map).preloadedSkills).toEqual(["generate-endpoint-tests"]);
  });
});

describe("buildAgentAriaLabel (freeze §3.3, D5 — literal template)", () => {
  it("the minimal fixture (no optionals, can write, no memory, no skills) omits every optional segment", () => {
    const decor: AgentNodeDecor = { model: "sonnet", preloadedSkills: [], canWrite: true, hasMemory: false };
    expect(buildAgentAriaLabel(decor, "claude", "on-demand")).toBe("agente claude · modelo sonnet · fase on-demand");
  });

  it("the full fixture emits every optional segment in the frozen order", () => {
    const decor: AgentNodeDecor = {
      model: "fable",
      preloadedSkills: ["analyze-requirement", "gap-analysis", "seed-project-conventions"],
      maxTurns: 30,
      canWrite: false,
      hasMemory: true,
    };
    expect(buildAgentAriaLabel(decor, "po-analyst", "1")).toBe(
      "agente po-analyst · modelo fable · fase 1 · máx 30 turnos · sin escritura · con memoria · " +
        "skills precargadas: analyze-requirement, gap-analysis y 1 más",
    );
  });

  it("exactly 1 preloaded skill: names it with no 'más' suffix", () => {
    const decor: AgentNodeDecor = { model: "sonnet", preloadedSkills: ["implement-story"], canWrite: true, hasMemory: false };
    expect(buildAgentAriaLabel(decor, "backend-developer", "4a")).toContain("skills precargadas: implement-story");
  });

  it("exactly 2 preloaded skills: joins with 'y', no 'más'", () => {
    const decor: AgentNodeDecor = { model: "sonnet", preloadedSkills: ["a", "b"], canWrite: true, hasMemory: false };
    expect(buildAgentAriaLabel(decor, "x", "1")).toContain("skills precargadas: a y b");
  });
});
