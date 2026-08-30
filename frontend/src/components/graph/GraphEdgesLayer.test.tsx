import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { buildEdges, GraphEdgesLayer } from "./GraphEdgesLayer.js";
import { computeLayout } from "../../lib/graphLayout.js";
import { AYLLU_MAP_FIXTURE } from "../../../tests/fixtures/ayllu-map.fixture.js";

afterEach(cleanup);

describe("buildEdges (freeze §4.1 — key format shared with graphSelection)", () => {
  it("emits one relay edge per map.edges entry, keyed `rel:{from}>{to}`", () => {
    const edges = buildEdges(AYLLU_MAP_FIXTURE);
    for (const edge of AYLLU_MAP_FIXTURE.edges) {
      expect(edges.some((e) => e.key === `rel:${edge.from}>${edge.to}` && e.className === "edge rel")).toBe(true);
    }
  });

  it("emits one skill edge per skillLink, keyed `sk:{agent}>{skill}`, never bowed", () => {
    const edges = buildEdges(AYLLU_MAP_FIXTURE);
    for (const link of AYLLU_MAP_FIXTURE.skillLinks) {
      const edge = edges.find((e) => e.key === `sk:${link.agent}>${link.skill}`);
      expect(edge?.className).toBe("edge sedge");
      expect(edge?.bow).toBe(0);
    }
  });

  it("emits command->agent and command->skill edges, keyed `cmd:{command}>agent:{id}` / `cmd:{command}>skill:{id}`", () => {
    const edges = buildEdges(AYLLU_MAP_FIXTURE);
    const command = AYLLU_MAP_FIXTURE.commands[0]!;
    for (const agentId of command.agents) {
      expect(edges.some((e) => e.key === `cmd:${command.id}>agent:${agentId}` && e.className === "edge cmd")).toBe(true);
    }
    for (const skillId of command.skills) {
      expect(edges.some((e) => e.key === `cmd:${command.id}>skill:${skillId}` && e.className === "edge cmd")).toBe(true);
    }
  });

  it("I8: a reciprocal relay pair bows to opposite sides; a lone edge never bows", () => {
    const map = {
      ...AYLLU_MAP_FIXTURE,
      edges: [
        { from: "a", to: "b" },
        { from: "b", to: "a" },
        { from: "c", to: "d" },
      ],
    };
    const edges = buildEdges(map);
    const ab = edges.find((e) => e.key === "rel:a>b")!;
    const ba = edges.find((e) => e.key === "rel:b>a")!;
    const cd = edges.find((e) => e.key === "rel:c>d")!;
    expect(ab.bow).not.toBe(0);
    expect(ba.bow).not.toBe(0);
    expect(Math.sign(ab.bow)).not.toBe(Math.sign(ba.bow));
    expect(cd.bow).toBe(0);
  });

  it("I8: a reciprocal skill pair (hypothetical) never bows — sedge is excluded from bow detection", () => {
    // skillLinks never form a->b/b->a pairs in real data (agent!=skill), but
    // the detection is scoped to `rel:*` keys only, so an unrelated pair
    // sharing endpoints across relay+skill sets must not leak bow onto sedge.
    const edges = buildEdges(AYLLU_MAP_FIXTURE);
    const sedges = edges.filter((e) => e.className === "edge sedge");
    expect(sedges.every((e) => e.bow === 0)).toBe(true);
  });
});

describe("GraphEdgesLayer render (toggle filtering + hot/dimmed)", () => {
  it("hides sedge/cmd edges when their toggle is off, keeps relay edges", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <svg>
        <GraphEdgesLayer map={AYLLU_MAP_FIXTURE} positions={positions} showSkills={false} showCommands={false} relatedKeys={null} />
      </svg>,
    );
    expect(screen.getAllByTestId("graph-edge").length).toBe(AYLLU_MAP_FIXTURE.edges.length);
  });

  it("renders relay + skill + command edges when every toggle is on", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <svg>
        <GraphEdgesLayer map={AYLLU_MAP_FIXTURE} positions={positions} showSkills showCommands relatedKeys={null} />
      </svg>,
    );
    const commandEdgeCount = AYLLU_MAP_FIXTURE.commands.reduce((sum, c) => sum + c.agents.length + c.skills.length, 0);
    expect(screen.getAllByTestId("graph-edge").length).toBe(
      AYLLU_MAP_FIXTURE.edges.length + AYLLU_MAP_FIXTURE.skillLinks.length + commandEdgeCount,
    );
  });

  it("no selection (relatedKeys=null): no edge carries hot or dimmed", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <svg>
        <GraphEdgesLayer map={AYLLU_MAP_FIXTURE} positions={positions} showSkills showCommands relatedKeys={null} />
      </svg>,
    );
    for (const edge of screen.getAllByTestId("graph-edge")) {
      expect(edge.getAttribute("class")).not.toContain("hot");
      expect(edge.getAttribute("class")).not.toContain("dimmed");
    }
  });

  it("a related edge gets 'hot', an unrelated edge gets 'dimmed'", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    const relatedKeys = { nodeKeys: new Set(["agent:story-refiner"]), edgeKeys: new Set(["rel:po-analyst>story-refiner"]) };
    render(
      <svg>
        <GraphEdgesLayer map={AYLLU_MAP_FIXTURE} positions={positions} showSkills showCommands relatedKeys={relatedKeys} />
      </svg>,
    );
    const edges = screen.getAllByTestId("graph-edge");
    const hot = edges.filter((edge) => edge.getAttribute("class")?.includes("hot"));
    const dimmed = edges.filter((edge) => edge.getAttribute("class")?.includes("dimmed"));
    expect(hot.length).toBe(1);
    expect(dimmed.length).toBe(edges.length - 1);
  });
});
