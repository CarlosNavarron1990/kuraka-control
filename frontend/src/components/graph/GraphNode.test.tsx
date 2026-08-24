import { afterEach, describe, expect, it, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { GraphNode } from "./GraphNode.js";

afterEach(cleanup);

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

describe("GraphNode", () => {
  it("S3.7 an agentKey with NO corresponding --ag-* token resolves through var(--ag-default)", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:fixture-only-agent"
        kind="agent"
        label="fixture-only-agent"
        agentKey="fixture-only-agent"
        x={0}
        y={0}
        selected={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    const dot = getByRole("button").querySelector('span[aria-hidden="true"]');
    expect(dot?.getAttribute("style")).toContain("var(--ag-default)");
  });

  it("S3.8 an agentKey WITH a token still uses the fallback FORM, not a bare var(--ag-<key>)", () => {
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:backend-developer"
        kind="agent"
        label="backend-developer"
        agentKey="backend-developer"
        x={0}
        y={0}
        selected={false}
        onSelect={() => {}}
        onDragMove={() => {}}
      />,
    );
    const dot = getByRole("button").querySelector('span[aria-hidden="true"]');
    const style = dot?.getAttribute("style") ?? "";
    expect(style).toContain("var(--ag-backend-developer, var(--ag-default))");
  });

  it("S3.9 pointerdown + pointermove invokes onDragMove(id, x, y) with updated coordinates", () => {
    const onDragMove = vi.fn();
    const { getByRole } = render(
      <GraphNode
        nodeKey="agent:backend-developer"
        kind="agent"
        label="backend-developer"
        x={10}
        y={20}
        selected={false}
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
          x={10}
          y={20}
          selected={false}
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
