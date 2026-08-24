/**
 * Covers S9-3's GraphCanvas cases (S3.10-13) AND — per the test plan's own
 * "GraphCanvas.test.tsx (or Ayllu.test.tsx — pick one, do not duplicate)"
 * instruction — the Ayllu composition cases (S3.14-18) and the api/ayllu.ts
 * hook cases (S3.19-22). Neither `Ayllu.test.tsx` nor an `api/ayllu.test.ts`
 * is in S9-3's authorized file set, so all co-locate here rather than
 * spawning new files outside that set (rules/17 T9 scope fidelity).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AylluDoc } from "@kuraka-control/contracts";
import { GraphCanvas } from "./GraphCanvas.js";
import { PromptViewer } from "./PromptViewer.js";
import { Ayllu } from "../../routes/Ayllu.js";
import { useAylluDoc, useAylluMap } from "../../api/ayllu.js";
import { computeLayout } from "../../lib/graphLayout.js";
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

describe("GraphCanvas", () => {
  it("S3.10 renders one node per agent + skill + command in the fixture", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey={null}
        onSelectNode={() => {}}
        onDragMove={() => {}}
      />,
    );
    const nodes = screen.getAllByTestId("graph-node");
    expect(nodes.length).toBe(
      AYLLU_MAP_FIXTURE.agents.length + AYLLU_MAP_FIXTURE.skills.length + AYLLU_MAP_FIXTURE.commands.length,
    );
  });

  it("S3.11 renders one edge per relay edge + skill link in the fixture", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey={null}
        onSelectNode={() => {}}
        onDragMove={() => {}}
      />,
    );
    const edges = screen.getAllByTestId("graph-edge");
    expect(edges.length).toBe(AYLLU_MAP_FIXTURE.edges.length + AYLLU_MAP_FIXTURE.skillLinks.length);
  });

  it("S3.12 wheel changes the canvas transform scale, clamped to [0.5, 2.0]", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey={null}
        onSelectNode={() => {}}
        onDragMove={() => {}}
      />,
    );
    const canvas = screen.getByRole("group");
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
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey={null}
        onSelectNode={() => {}}
        onDragMove={() => {}}
      />,
    );
    const viewport = screen.getByTestId("graph-viewport");
    const transformBefore = viewport.style.transform;
    const node = screen.getAllByTestId("graph-node")[0]!;

    fireEvent.keyDown(node, { key: "ArrowUp" });

    expect(viewport.style.transform).toBe(transformBefore);
  });

  it("FIX1 an arrow keydown on the CANVAS itself still pans the viewport", () => {
    const positions = computeLayout(AYLLU_MAP_FIXTURE);
    render(
      <GraphCanvas
        map={AYLLU_MAP_FIXTURE}
        positions={positions}
        selectedKey={null}
        onSelectNode={() => {}}
        onDragMove={() => {}}
      />,
    );
    const canvas = screen.getByRole("group");
    const viewport = screen.getByTestId("graph-viewport");
    const transformBefore = viewport.style.transform;

    fireEvent.keyDown(canvas, { key: "ArrowUp" });

    expect(viewport.style.transform).not.toBe(transformBefore);
  });

  it("S3.13 an empty-vault fixture renders an explicit empty state, not zero silently-blank nodes", () => {
    render(
      <GraphCanvas
        map={AYLLU_MAP_EMPTY_FIXTURE}
        positions={{}}
        selectedKey={null}
        onSelectNode={() => {}}
        onDragMove={() => {}}
      />,
    );
    expect(screen.getByTestId("ayllu-empty-state")).toBeTruthy();
    expect(screen.queryAllByTestId("graph-node").length).toBe(0);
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
    const node = await screen.findByLabelText(`agente: ${firstAgent.id}`);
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
    const node = await screen.findByLabelText(`agente: ${firstAgent.id}`);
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
    const node = await screen.findByLabelText(`agente: ${firstAgent.id}`);
    fireEvent.click(node);
    await screen.findByText(firstAgent.desc);
    fireEvent.click(screen.getByRole("button", { name: "Ver prompt completo" }));

    const rawElement = await screen.findByTestId("prompt-raw");
    expect(rawElement.textContent).toBe(rawBody);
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
