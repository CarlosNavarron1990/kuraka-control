/**
 * Covers S9-3's GraphCanvas cases (S3.10-13) AND — per the test plan's own
 * "GraphCanvas.test.tsx (or Ayllu.test.tsx — pick one, do not duplicate)"
 * instruction — the Ayllu composition cases (S3.14-18) and the api/ayllu.ts
 * hook cases (S3.19-22). Neither `Ayllu.test.tsx` nor an `api/ayllu.test.ts`
 * is in S9-3's authorized file set, so all co-locate here rather than
 * spawning new files outside that set (rules/17 T9 scope fidelity).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement, ReactNode } from "react";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AylluDoc } from "@kuraka-control/contracts";
import { GraphCanvas } from "./GraphCanvas.js";
import { PromptViewer } from "./PromptViewer.js";
import { Ayllu } from "../../routes/Ayllu.js";
import { useAylluDoc, useAylluMap } from "../../api/ayllu.js";
import { computeLayout } from "../../lib/graphLayout.js";
import { computeScaleFloor, useCanvasView } from "../../lib/useCanvasView.js";
import { AYLLU_MAP_EMPTY_FIXTURE, AYLLU_MAP_FIXTURE } from "../../../tests/fixtures/ayllu-map.fixture.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderWithQueryClient(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // MemoryRouter: as of the integration cycle (INT-1), Ayllu wraps its content
  // in <AppShell>, whose Sidebar/NavItem render react-router <Link>s — those
  // throw outside a Router context. Inert for the non-Ayllu cases in this file.
  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  );
}

function queryClientWrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function mockFetchJson(handler: (url: string) => unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const body = handler(url);
      return { ok: true, status: 200, json: async () => body } as Response;
    }),
  );
}

/** Reduces repetition across the render calls below — every GraphCanvas
 *  test that doesn't care about selection passes these no-op handlers. */
function noopHandlers() {
  return { onSelectNode: () => {}, onDragMove: () => {}, onDeselect: () => {} };
}

describe("GraphCanvas", () => {
  it("S3.10 renders one node per agent + skill + command in the fixture", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    const nodes = screen.getAllByTestId("graph-node");
    expect(nodes.length).toBe(
      AYLLU_MAP_FIXTURE.agents.length + AYLLU_MAP_FIXTURE.skills.length + AYLLU_MAP_FIXTURE.commands.length,
    );
  });

  it("S3.11 renders one edge per relay edge + skill link + command member link in the fixture", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    const edges = screen.getAllByTestId("graph-edge");
    const commandEdgeCount = AYLLU_MAP_FIXTURE.commands.reduce((sum, c) => sum + c.agents.length + c.skills.length, 0);
    expect(edges.length).toBe(AYLLU_MAP_FIXTURE.edges.length + AYLLU_MAP_FIXTURE.skillLinks.length + commandEdgeCount);
  });

  it("S3.12 wheel changes the canvas transform scale, clamped to [0.5, 2.0]", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    const canvas = screen.getByRole("group", { name: /Mapa de agentes/ });
    const viewport = screen.getByTestId("graph-viewport");

    for (let i = 0; i < 30; i += 1) {
      fireEvent.wheel(canvas, { deltaY: -100 });
    }
    expect(viewport.style.transform).toContain("scale(2)");

    for (let i = 0; i < 60; i += 1) {
      fireEvent.wheel(canvas, { deltaY: 100 });
    }
    expect(viewport.style.transform).toContain("scale(0.5)");
  });

  it("FIX1 an arrow keydown on a NODE leaves the canvas transform unchanged (node stops propagation)", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    const viewport = screen.getByTestId("graph-viewport");
    const transformBefore = viewport.style.transform;
    const node = screen.getAllByTestId("graph-node")[0]!;

    fireEvent.keyDown(node, { key: "ArrowUp" });

    expect(viewport.style.transform).toBe(transformBefore);
  });

  it("FIX1 an arrow keydown on the CANVAS itself still pans the viewport", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    const canvas = screen.getByRole("group", { name: /Mapa de agentes/ });
    const viewport = screen.getByTestId("graph-viewport");
    const transformBefore = viewport.style.transform;

    fireEvent.keyDown(canvas, { key: "ArrowUp" });

    expect(viewport.style.transform).not.toBe(transformBefore);
  });

  it("S3.13 an empty-vault fixture renders an explicit empty state, not zero silently-blank nodes", () => {
    render(
      <GraphCanvas map={AYLLU_MAP_EMPTY_FIXTURE} positions={{}} selectedKey={null} {...noopHandlers()} showSkills={false} showCommands />,
    );
    expect(screen.getByTestId("ayllu-empty-state")).toBeTruthy();
    expect(screen.queryAllByTestId("graph-node").length).toBe(0);
  });

  it("B10 titles each region as real, visible text — not just a decorative box", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    expect(screen.getByText("Ciclo /kuraka · fases 1–7")).toBeTruthy();
    expect(screen.getByText("Entrada · una vez por proyecto")).toBeTruthy();
    expect(screen.getByText("On-demand · fuera del ciclo")).toBeTruthy();
    expect(screen.getByText("Comandos · los workflows que convocan al ayllu")).toBeTruthy();
    expect(screen.getByText("Sin clasificar · no declarados en kuraka.md")).toBeTruthy();
  });

  it("B7 each region renders as an accessible group with a matching aria-label", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    expect(screen.getByRole("group", { name: "Ciclo /kuraka · fases 1–7" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Sin clasificar · no declarados en kuraka.md" })).toBeTruthy();
  });

  it("B4 showSkills=false hides skill nodes and their skill-link edges; showCommands=false hides command nodes+edges", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills={false} showCommands={false} />,
    );
    expect(screen.queryByLabelText(`skill: ${AYLLU_MAP_FIXTURE.skills[0]!.id}`)).toBeNull();
    expect(screen.queryByLabelText(`comando: ${AYLLU_MAP_FIXTURE.commands[0]!.id}`)).toBeNull();
    // Only the relay edges remain — the fixture's skillLink/command edges are hidden with their nodes.
    expect(screen.getAllByTestId("graph-edge").length).toBe(AYLLU_MAP_FIXTURE.edges.length);
  });

  it("B4 showSkills=true / showCommands=true renders every node's edge, including skill + command links", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    expect(screen.getByLabelText(`skill: ${AYLLU_MAP_FIXTURE.skills[0]!.id}`)).toBeTruthy();
    const commandEdgeCount = AYLLU_MAP_FIXTURE.commands.reduce((sum, c) => sum + c.agents.length + c.skills.length, 0);
    expect(screen.getAllByTestId("graph-edge").length).toBe(
      AYLLU_MAP_FIXTURE.edges.length + AYLLU_MAP_FIXTURE.skillLinks.length + commandEdgeCount,
    );
  });
});

describe("GraphCanvas selection + dimming (SCHEMA-FROZEN-REQ-20260829-S9C §5, I3/I9)", () => {
  it("selecting a node dims unrelated nodes; the selected node itself is never dimmed", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey="agent:story-refiner"
        {...noopHandlers()}
        showSkills
        showCommands
      />,
    );
    const selected = screen.getByLabelText(/^agente story-refiner/);
    expect(selected.className).not.toContain("dimmed");
    // amauta (entry region) has no relation to story-refiner in the fixture.
    const unrelated = screen.getByLabelText(/^agente amauta/);
    expect(unrelated.className).toContain("dimmed");
  });

  it("no selection: no node carries 'dimmed'", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(<GraphCanvas map={AYLLU_MAP_FIXTURE} positions={positions} selectedKey={null} {...noopHandlers()} showSkills showCommands />);
    for (const node of screen.getAllByTestId("graph-node")) {
      expect(node.className).not.toContain("dimmed");
    }
  });

  it("Escape on the canvas invokes onDeselect", () => {
    const onDeselect = vi.fn();
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey="agent:story-refiner"
        onSelectNode={() => {}}
        onDragMove={() => {}}
        onDeselect={onDeselect}
        showSkills
        showCommands
      />,
    );
    fireEvent.keyDown(screen.getByRole("group", { name: /Mapa de agentes/ }), { key: "Escape" });
    expect(onDeselect).toHaveBeenCalled();
  });

  it("a click directly on the canvas background invokes onDeselect; a click on a node does not", () => {
    const onDeselect = vi.fn();
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey="agent:story-refiner"
        onSelectNode={() => {}}
        onDragMove={() => {}}
        onDeselect={onDeselect}
        showSkills
        showCommands
      />,
    );
    fireEvent.click(screen.getAllByTestId("graph-node")[0]!);
    expect(onDeselect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("group", { name: /Mapa de agentes/ }));
    expect(onDeselect).toHaveBeenCalled();
  });
});

describe("useCanvasView scale floor (B5/V10 — SCHEMA-FROZEN-REQ-20260825-S9B §4.2)", () => {
  it("floor stays at the fixed MIN_SCALE when fitScale is undefined (unchanged default)", () => {
    expect(computeScaleFloor(undefined)).toBe(0.5);
  });

  it("floor drops to fitScale when the graph needs more zoom-out than MIN_SCALE allows", () => {
    expect(computeScaleFloor(0.22)).toBeCloseTo(0.22);
  });

  it("floor never rises above MIN_SCALE even when fitScale is larger (graph already fits)", () => {
    expect(computeScaleFloor(0.9)).toBe(0.5);
  });
});

describe("useCanvasView fitScale re-snap (defect fix — /ayllu opened 44% too zoomed-in, Comandos region below the fold)", () => {
  it("re-applies fitScale on every recompute while the user hasn't interacted yet", () => {
    const { result, rerender } = renderHook(({ fitScale }) => useCanvasView(fitScale), {
      initialProps: { fitScale: 0.4 as number | undefined },
    });
    expect(result.current.view.scale).toBeCloseTo(0.4);

    // Simulates a later fitScale recompute BEFORE any user interaction —
    // e.g. region positions settling into their final size, or a window
    // resize. The view must re-snap, not stay frozen on the first (possibly
    // transient) value — that freeze was the reported defect.
    act(() => {
      rerender({ fitScale: 0.7 });
    });
    expect(result.current.view.scale).toBeCloseTo(0.7);
  });

  it("stops re-snapping once the user interacts, so a later recompute never undoes their view", () => {
    const { result, rerender } = renderHook(({ fitScale }) => useCanvasView(fitScale), {
      initialProps: { fitScale: 0.4 as number | undefined },
    });
    expect(result.current.view.scale).toBeCloseTo(0.4);

    act(() => {
      result.current.handleKeyDown({
        key: "ArrowRight",
        preventDefault: () => {},
      } as unknown as ReactKeyboardEvent<HTMLDivElement>);
    });
    const panned = result.current.view;
    expect(panned.x).toBeLessThan(0); // ArrowRight pans x by -PAN_STEP

    // A later fitScale recompute (e.g. a window resize) must not undo the
    // pan the user just made, nor re-snap the scale.
    act(() => {
      rerender({ fitScale: 0.9 });
    });
    expect(result.current.view.x).toBe(panned.x);
    expect(result.current.view.scale).toBeCloseTo(panned.scale);
  });
});

describe("Ayllu composition (co-located — no dedicated Ayllu.test.tsx in the authorized file set)", () => {
  it("S3.14 shows a loading state while useAylluMap is pending", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>(() => {})),
    );
    renderWithQueryClient(<Ayllu />);
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("S3.15 shows an error state when useAylluMap errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }) as Response),
    );
    renderWithQueryClient(<Ayllu />);
    const alert = await screen.findByRole("alert");
    expect(alert).toBeTruthy();
  });

  it("S3.16 clicking a node opens NodeDetailPanel with that node's data", async () => {
    mockFetchJson((url) => {
      if (url === "/api/ayllu/map") return AYLLU_MAP_FIXTURE;
      throw new Error(`unexpected fetch: ${url}`);
    });
    renderWithQueryClient(<Ayllu />);

    const firstAgent = AYLLU_MAP_FIXTURE.agents[0]!;
    const node = await screen.findByLabelText(new RegExp(`^agente \\b${firstAgent.id}\\b`));
    fireEvent.click(node);

    expect(await screen.findByText(firstAgent.desc)).toBeTruthy();
  });

  it("S3.17 useAylluDoc is not invoked until the user opens the prompt viewer from NodeDetailPanel", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/ayllu/map") return { ok: true, status: 200, json: async () => AYLLU_MAP_FIXTURE } as Response;
      const doc: AylluDoc = { kind: "agent", id: AYLLU_MAP_FIXTURE.agents[0]!.id, raw: "# fixture prompt body" };
      return { ok: true, status: 200, json: async () => doc } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);
    renderWithQueryClient(<Ayllu />);

    const firstAgent = AYLLU_MAP_FIXTURE.agents[0]!;
    const node = await screen.findByLabelText(new RegExp(`^agente \\b${firstAgent.id}\\b`));
    fireEvent.click(node);
    await screen.findByText(firstAgent.desc);

    expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/api/ayllu/doc/"))).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Ver prompt completo" }));

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/api/ayllu/doc/"))).toBe(true);
    });
  });

  it("S3.18 the prompt viewer displays useAylluDoc's raw content verbatim", async () => {
    const rawBody = "# fixture prompt body\n\nverbatim, byte-for-byte.";
    mockFetchJson((url) => {
      if (url === "/api/ayllu/map") return AYLLU_MAP_FIXTURE;
      const doc: AylluDoc = { kind: "agent", id: AYLLU_MAP_FIXTURE.agents[0]!.id, raw: rawBody };
      return doc;
    });
    renderWithQueryClient(<Ayllu />);

    const firstAgent = AYLLU_MAP_FIXTURE.agents[0]!;
    const node = await screen.findByLabelText(new RegExp(`^agente \\b${firstAgent.id}\\b`));
    fireEvent.click(node);
    await screen.findByText(firstAgent.desc);
    fireEvent.click(screen.getByRole("button", { name: "Ver prompt completo" }));

    const rawElement = await screen.findByTestId("prompt-raw");
    expect(rawElement.textContent).toBe(rawBody);
  });

  it("B4 skills are hidden and commands shown by default; the toggle buttons flip visibility", async () => {
    mockFetchJson((url) => {
      if (url === "/api/ayllu/map") return AYLLU_MAP_FIXTURE;
      throw new Error(`unexpected fetch: ${url}`);
    });
    renderWithQueryClient(<Ayllu />);

    await screen.findByLabelText(new RegExp(`^agente \\b${AYLLU_MAP_FIXTURE.agents[0]!.id}\\b`));
    expect(screen.queryByLabelText(`skill: ${AYLLU_MAP_FIXTURE.skills[0]!.id}`)).toBeNull();
    expect(screen.getByLabelText(`comando: ${AYLLU_MAP_FIXTURE.commands[0]!.id}`)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mostrar skills", pressed: false })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mostrar comandos", pressed: true })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar skills" }));
    expect(await screen.findByLabelText(`skill: ${AYLLU_MAP_FIXTURE.skills[0]!.id}`)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mostrar skills", pressed: true })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar comandos" }));
    expect(screen.queryByLabelText(`comando: ${AYLLU_MAP_FIXTURE.commands[0]!.id}`)).toBeNull();
  });

  it("B12 no persistence-driven 'Reordenar' (reset layout) button exists anywhere on the screen (Q3)", async () => {
    mockFetchJson((url) => {
      if (url === "/api/ayllu/map") return AYLLU_MAP_FIXTURE;
      throw new Error(`unexpected fetch: ${url}`);
    });
    renderWithQueryClient(<Ayllu />);
    await screen.findByLabelText(new RegExp(`^agente \\b${AYLLU_MAP_FIXTURE.agents[0]!.id}\\b`));
    expect(screen.queryByRole("button", { name: /reordenar/i })).toBeNull();
  });
});

describe("api/ayllu hooks (co-located — no dedicated api/ayllu.test.ts in the authorized file set)", () => {
  it("S3.19 useAylluMap fetches and zod-parses the full map (every field)", async () => {
    mockFetchJson(() => AYLLU_MAP_FIXTURE);
    const { result } = renderHook(() => useAylluMap(), { wrapper: queryClientWrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(AYLLU_MAP_FIXTURE);
  });

  it("S3.20 a payload that fails AylluMap.parse surfaces as a query error, not a silent crash/undefined", async () => {
    mockFetchJson(() => ({ bogus: "not an AylluMap" }));
    const { result } = renderHook(() => useAylluMap(), { wrapper: queryClientWrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it("S3.21 useAylluDoc(kind, id, false) never calls fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderHook(() => useAylluDoc("agent", "backend-developer", false), { wrapper: queryClientWrapper });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("S3.22 useAylluDoc(kind, id, true) fetches GET /api/ayllu/doc/:kind/:id and zod-parses it", async () => {
    const doc: AylluDoc = { kind: "agent", id: "backend-developer", raw: "# body" };
    mockFetchJson(() => doc);
    const { result } = renderHook(() => useAylluDoc("agent", "backend-developer", true), {
      wrapper: queryClientWrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(doc);
  });
});

describe("PromptViewer dialog contract (co-located — no dedicated PromptViewer.test.tsx in the authorized file set)", () => {
  it("FIX2 is a proper modal dialog: aria-modal, and the close button holds focus after open", async () => {
    const doc: AylluDoc = { kind: "agent", id: "backend-developer", raw: "# body" };
    mockFetchJson(() => doc);
    const { getByRole } = renderWithQueryClient(
      <PromptViewer kind="agent" id="backend-developer" onClose={() => {}} />,
    );

    const dialog = getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");

    const closeButton = await screen.findByRole("button", { name: "Cerrar prompt" });
    await waitFor(() => expect(document.activeElement).toBe(closeButton));
  });

  it("FIX2 Escape invokes onClose", async () => {
    const doc: AylluDoc = { kind: "agent", id: "backend-developer", raw: "# body" };
    mockFetchJson(() => doc);
    const onClose = vi.fn();
    const { getByRole } = renderWithQueryClient(
      <PromptViewer kind="agent" id="backend-developer" onClose={onClose} />,
    );

    fireEvent.keyDown(getByRole("dialog"), { key: "Escape" });

    expect(onClose).toHaveBeenCalled();
  });
});
