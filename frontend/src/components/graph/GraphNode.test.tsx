import { afterEach, describe, expect, it, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { GraphNode } from "./GraphNode.js";
import type { AgentNodeDecor } from "../../lib/graphDecor.js";

afterEach(cleanup);

const FULL_DECOR: AgentNodeDecor = {
  model: "fable",
  cyclePhase: "1",
  preloadedSkills: ["analyze-requirement", "gap-analysis", "seed-project-conventions"],
  maxTurns: 30,
  canWrite: false,
  hasMemory: true,
};

const MINIMAL_DECOR: AgentNodeDecor = {
  model: "sonnet",
  preloadedSkills: [],
  canWrite: true,
  hasMemory: false,
};

/**
 * jsdom (v25, this project's test env) does not implement `window.PointerEvent`
 * or `Element.prototype.setPointerCapture` — `@testing-library`'s
 * `fireEvent.pointerDown` silently falls back to a bare `Event` that drops
 * `clientX`/`clientY`/`pointerId`. Dispatch manually and attach them as own
 * properties instead; React's synthetic event reads them off the native
 * event by name regardless of its prototype chain.
 */
function dispatchPointer(
  target: Element,
  type: "pointerdown" | "pointermove" | "pointerup",
  init: { clientX: number; clientY: number; pointerId: number },
) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, init);
  target.dispatchEvent(event);
}

describe("GraphNode — tier border/glow (freeze §1.1, I1)", () => {
  it("a recognized model gets its tier class", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:po-analyst"
        kind="agent"
        label="po-analyst"
        decor={FULL_DECOR}
        faseTxt="1"
        x={0}
        y={0}
        selected={false}
        dimmed={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    expect(getByRole("button").className).toContain("t-fable");
  });

  it("an unrecognized model gets NO tier class — never defaults to opus", () => {
    const decor: AgentNodeDecor = { ...MINIMAL_DECOR, model: "gpt-5" };
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:unknown"
        kind="agent"
        label="unknown"
        decor={decor}
        faseTxt="on-demand"
        x={0}
        y={0}
        selected={false}
        dimmed={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    const className = getByRole("button").className;
    expect(className).not.toContain("t-fable");
    expect(className).not.toContain("t-opus");
    expect(className).not.toContain("t-sonnet");
    expect(className).not.toContain("t-haiku");
  });
});

describe("GraphNode — accessible name composition (freeze §3.3)", () => {
  it("an agent node's aria-label is the composed governance string, not the bare id", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:po-analyst"
        kind="agent"
        label="po-analyst"
        decor={FULL_DECOR}
        faseTxt="1"
        x={0}
        y={0}
        selected={false}
        dimmed={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    expect(getByRole("button").getAttribute("aria-label")).toBe(
      "agente po-analyst · modelo fable · fase 1 · máx 30 turnos · sin escritura · con memoria · " +
        "skills precargadas: analyze-requirement, gap-analysis y 1 más",
    );
  });

  it("skill/command nodes keep the plain 'kind: id' aria-label (unchanged)", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="skill:implement-story"
        kind="skill"
        label="implement-story"
        x={0}
        y={0}
        selected={false}
        dimmed={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    expect(getByRole("button").getAttribute("aria-label")).toBe("skill: implement-story");
  });
});

describe("GraphNode — every governance glyph is aria-hidden (I6)", () => {
  it("no glyph-bearing span is reachable by the accessible name", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:po-analyst"
        kind="agent"
        label="po-analyst"
        decor={FULL_DECOR}
        faseTxt="1"
        x={0}
        y={0}
        selected={false}
        dimmed={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    const button = getByRole("button");
    const glyphSpans = button.querySelectorAll(".skc, .mini");
    expect(glyphSpans.length).toBeGreaterThan(0);
    glyphSpans.forEach((span) => {
      expect(span.getAttribute("aria-hidden")).toBe("true");
    });
  });
});

describe("GraphNode — selected/dimmed classes (freeze §5)", () => {
  it("selected renders the 'sel' class", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:po-analyst"
        kind="agent"
        label="po-analyst"
        decor={MINIMAL_DECOR}
        faseTxt="on-demand"
        x={0}
        y={0}
        selected
        dimmed={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    expect(getByRole("button").className).toContain("sel");
  });

  it("dimmed renders the 'dimmed' class", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:po-analyst"
        kind="agent"
        label="po-analyst"
        decor={MINIMAL_DECOR}
        faseTxt="on-demand"
        x={0}
        y={0}
        selected={false}
        dimmed
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    expect(getByRole("button").className).toContain("dimmed");
  });
});

describe("GraphNode — drag/keyboard nudge (unchanged behavior)", () => {
  it("pointerdown + pointermove invokes onDragMove(id, x, y) with updated coordinates", () => {
    const onDragMove = vi.fn();
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:backend-developer"
        kind="agent"
        label="backend-developer"
        decor={MINIMAL_DECOR}
        faseTxt="4a"
        x={10}
        y={20}
        selected={false}
        dimmed={false}
        onSelect={() => {}}
        onDragMove={onDragMove}
      />,
    );
    const button = getByRole("button");

    dispatchPointer(button, "pointerdown", { clientX: 100, clientY: 100, pointerId: 1 });
    dispatchPointer(button, "pointermove", { clientX: 130, clientY: 90, pointerId: 1 });

    expect(onDragMove).toHaveBeenCalledWith("agent:backend-developer", 40, 10);
  });

  it("FIX1 ArrowUp keydown nudges the node AND stops propagation so it never also reaches the canvas", () => {
    const onDragMove = vi.fn();
    const bubbledHandler = vi.fn();
    const { getByRole } = render(
      <div onKeyDown={bubbledHandler}>
        <GraphNode
          nodeKey="agent:backend-developer"
          kind="agent"
          label="backend-developer"
          decor={MINIMAL_DECOR}
          faseTxt="4a"
          x={10}
          y={20}
          selected={false}
          dimmed={false}
          onSelect={() => {}}
          onDragMove={onDragMove}
        />
      </div>,
    );
    const button = getByRole("button");

    fireEvent.keyDown(button, { key: "ArrowUp" });

    expect(onDragMove).toHaveBeenCalledWith("agent:backend-developer", 10, 8);
    expect(bubbledHandler).not.toHaveBeenCalled();
  });
});
