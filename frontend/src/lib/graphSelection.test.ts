import { describe, expect, it } from "vitest";
import { computeRelatedSet, deriveRelationLines } from "./graphSelection.js";
import { AYLLU_MAP_FIXTURE } from "../../tests/fixtures/ayllu-map.fixture.js";

describe("computeRelatedSet (freeze §4.1, §5, I9)", () => {
  it("always includes the selected node itself", () => {
    const related = computeRelatedSet("agent:story-refiner", AYLLU_MAP_FIXTURE);
    expect(related.nodeKeys.has("agent:story-refiner")).toBe(true);
  });

  it("includes relay-edge neighbors and the shared `rel:*` key (§4.1 table)", () => {
    // fixture: po-analyst -> story-refiner -> backend-developer -> frontend-developer
    const related = computeRelatedSet("agent:story-refiner", AYLLU_MAP_FIXTURE);
    expect(related.nodeKeys.has("agent:po-analyst")).toBe(true);
    expect(related.nodeKeys.has("agent:backend-developer")).toBe(true);
    expect(related.edgeKeys.has("rel:po-analyst>story-refiner")).toBe(true);
    expect(related.edgeKeys.has("rel:story-refiner>backend-developer")).toBe(true);
    // Not related: an edge two hops away.
    expect(related.edgeKeys.has("rel:backend-developer>frontend-developer")).toBe(false);
  });

  it("includes a preloaded-skill link and its `sk:*` key", () => {
    const related = computeRelatedSet("agent:backend-developer", AYLLU_MAP_FIXTURE);
    expect(related.nodeKeys.has("skill:implement-story")).toBe(true);
    expect(related.edgeKeys.has("sk:backend-developer>implement-story")).toBe(true);
  });

  it("includes a command's member agents/skills and their `cmd:*` keys, from EITHER side", () => {
    const fromCommand = computeRelatedSet("command:kuraka", AYLLU_MAP_FIXTURE);
    expect(fromCommand.nodeKeys.has("agent:po-analyst")).toBe(true);
    expect(fromCommand.nodeKeys.has("agent:story-refiner")).toBe(true);
    expect(fromCommand.nodeKeys.has("skill:implement-story")).toBe(true);
    expect(fromCommand.edgeKeys.has("cmd:kuraka>agent:po-analyst")).toBe(true);
    expect(fromCommand.edgeKeys.has("cmd:kuraka>skill:implement-story")).toBe(true);

    const fromMember = computeRelatedSet("agent:po-analyst", AYLLU_MAP_FIXTURE);
    expect(fromMember.nodeKeys.has("command:kuraka")).toBe(true);
    expect(fromMember.edgeKeys.has("cmd:kuraka>agent:po-analyst")).toBe(true);
  });

  it("an unrelated node's key never appears", () => {
    const related = computeRelatedSet("agent:amauta", AYLLU_MAP_FIXTURE);
    expect(related.nodeKeys.has("agent:frontend-developer")).toBe(false);
  });

  it("is deterministic across repeated calls with the same input", () => {
    const a = computeRelatedSet("agent:story-refiner", AYLLU_MAP_FIXTURE);
    const b = computeRelatedSet("agent:story-refiner", AYLLU_MAP_FIXTURE);
    expect([...a.nodeKeys].sort()).toEqual([...b.nodeKeys].sort());
    expect([...a.edgeKeys].sort()).toEqual([...b.edgeKeys].sort());
  });
});

describe("deriveRelationLines (freeze §5.4, I5 — same source arrays as computeRelatedSet)", () => {
  it("splits relay edges into receivesFrom / deliversTo by direction", () => {
    const lines = deriveRelationLines("agent:story-refiner", AYLLU_MAP_FIXTURE);
    expect(lines.receivesFrom).toEqual(["po-analyst"]);
    expect(lines.deliversTo).toEqual(["backend-developer"]);
  });

  it("lists commands that include this node as summonedBy", () => {
    const lines = deriveRelationLines("agent:po-analyst", AYLLU_MAP_FIXTURE);
    expect(lines.summonedBy).toEqual(["kuraka"]);
  });

  it("a node with no relations returns three empty arrays", () => {
    const lines = deriveRelationLines("agent:amauta", AYLLU_MAP_FIXTURE);
    expect(lines).toEqual({ receivesFrom: [], deliversTo: [], summonedBy: [] });
  });

  it("a command is never listed as summonedBy itself", () => {
    const lines = deriveRelationLines("command:kuraka", AYLLU_MAP_FIXTURE);
    expect(lines.summonedBy).toEqual([]);
  });
});
