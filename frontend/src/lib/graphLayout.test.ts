import { describe, expect, it } from "vitest";
import { computeLayout } from "./graphLayout.js";
import { AYLLU_MAP_EMPTY_FIXTURE, AYLLU_MAP_FIXTURE } from "../../tests/fixtures/ayllu-map.fixture.js";

describe("computeLayout", () => {
  it("S3.1 is deterministic across repeated calls with the same input", () => {
    const first = computeLayout(AYLLU_MAP_FIXTURE);
    const second = computeLayout(AYLLU_MAP_FIXTURE);
    expect(second).toEqual(first);
  });

  it("S3.2 agents with distinct phase values land in distinct lanes; unphased agents share a single trailing lane", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const phaseOneAgent = AYLLU_MAP_FIXTURE.agents.find((agent) => agent.phase === "1");
    const phaseTwoAgent = AYLLU_MAP_FIXTURE.agents.find((agent) => agent.phase === "2");
    const unphasedAgents = AYLLU_MAP_FIXTURE.agents.filter((agent) => agent.phase === undefined);
    expect(phaseOneAgent).toBeDefined();
    expect(phaseTwoAgent).toBeDefined();
    expect(unphasedAgents.length).toBeGreaterThan(1);

    const phaseOneX = positions[`agent:${phaseOneAgent!.id}`]!.x;
    const phaseTwoX = positions[`agent:${phaseTwoAgent!.id}`]!.x;
    expect(phaseOneX).not.toBe(phaseTwoX);

    const unphasedXs = unphasedAgents.map((agent) => positions[`agent:${agent.id}`]!.x);
    expect(new Set(unphasedXs).size).toBe(1);
  });

  it("S3.3 skill and command nodes get dedicated lanes positioned after ALL agent-phase lanes", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const agentXs = AYLLU_MAP_FIXTURE.agents.map((agent) => positions[`agent:${agent.id}`]!.x);
    const maxAgentX = Math.max(...agentXs);

    for (const skill of AYLLU_MAP_FIXTURE.skills) {
      expect(positions[`skill:${skill.id}`]!.x).toBeGreaterThan(maxAgentX);
    }
    for (const command of AYLLU_MAP_FIXTURE.commands) {
      expect(positions[`command:${command.id}`]!.x).toBeGreaterThan(maxAgentX);
    }
  });

  it("S3.4 within-lane ordering is alphabetical by id, not fixture/insertion order", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const unphasedAgents = AYLLU_MAP_FIXTURE.agents.filter((agent) => agent.phase === undefined);
    // The fixture deliberately lists these out of alphabetical order.
    const insertionOrderIds = unphasedAgents.map((agent) => agent.id);
    const alphabeticalIds = [...insertionOrderIds].sort((a, b) => a.localeCompare(b));
    expect(insertionOrderIds).not.toEqual(alphabeticalIds);

    const orderedByY = [...unphasedAgents]
      .sort((a, b) => positions[`agent:${a.id}`]!.y - positions[`agent:${b.id}`]!.y)
      .map((agent) => agent.id);
    expect(orderedByY).toEqual(alphabeticalIds);
  });

  it("S3.5 an empty map returns an empty position map without throwing", () => {
    expect(() => computeLayout(AYLLU_MAP_EMPTY_FIXTURE)).not.toThrow();
    expect(computeLayout(AYLLU_MAP_EMPTY_FIXTURE)).toEqual({});
  });

  it("S3.6 computeLayout's own output is never the object a consumer mutates", () => {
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
