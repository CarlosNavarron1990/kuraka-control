import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { AgentAppend, AppendRef, ProjectAppendsResponse, RegistryPathCheck } from "@kuraka-control/contracts";
import { AppendsSection } from "./AppendsSection.js";

/**
 * AppendsSection unit tests — jade half of the Agentes tab (Story A /
 * REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §10). No test fixes a
 * vault-real count/name/cycle (rules/17 T9.1 / SCHEMA-FROZEN I-A6) — every
 * fixture below is synthetic.
 */

const mockFetchProjectAppends = vi.fn();
const mockFetchRegistryPathCheck = vi.fn();
const mockFetchLayerFile = vi.fn();

vi.mock("../api/projectAppends.js", () => ({
  fetchProjectAppends: (...args: unknown[]) => mockFetchProjectAppends(...args),
}));
vi.mock("../api/projectRegistryPath.js", () => ({
  fetchRegistryPathCheck: (...args: unknown[]) => mockFetchRegistryPathCheck(...args),
}));
vi.mock("../api/projectLayer.js", () => ({
  fetchLayerFile: (...args: unknown[]) => mockFetchLayerFile(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeRef(overrides: Partial<AppendRef> = {}): AppendRef {
  return {
    ref: "REQ-fixture",
    kind: "req",
    first_line: 1,
    occurrences: 1,
    resolution: "resolved",
    cycle: "REQ-fixture",
    ...overrides,
  };
}

function makeEntry(overrides: Partial<AgentAppend> = {}): AgentAppend {
  return {
    agent: "fixture-agent",
    rel_path: "agents/fixture-agent.append.md",
    size_bytes: 200,
    lines: 12,
    headings: ["Fixture heading"],
    refs: [makeRef()],
    framework_agent_exists: true,
    readable: true,
    ...overrides,
  };
}

function makeResponse(overrides: Partial<ProjectAppendsResponse> = {}): ProjectAppendsResponse {
  return {
    name: "fixture-proj",
    registered_path: "/synthetic/fixture-proj",
    state: "ok",
    entries: [makeEntry()],
    empty: false,
    truncated: false,
    ...overrides,
  };
}

function makeRegistryPathCheck(overrides: Partial<RegistryPathCheck> = {}): RegistryPathCheck {
  return {
    name: "fixture-proj",
    registered_path: "/synthetic/fixture-proj",
    exists: true,
    is_directory: true,
    head_branch: "main",
    last_backup_branch: "main",
    last_backup: "2026-09-01",
    last_mount: "2026-09-01",
    status: "ok",
    ...overrides,
  };
}

function renderSection(props: { name: string; enabled?: boolean }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AppendsSection {...props} />
    </QueryClientProvider>,
  );
}

// ── Lazy fetch ────────────────────────────────────────────────────────────────

describe("AppendsSection — lazy fetch", () => {
  it("does NOT call fetchProjectAppends when enabled is false", async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse());
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj", enabled: false });
    await Promise.resolve();
    expect(mockFetchProjectAppends).not.toHaveBeenCalled();
  });

  it("fetches exactly once when enabled is true", async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse());
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });
    await waitFor(() => expect(mockFetchProjectAppends).toHaveBeenCalledTimes(1));
  });
});

// ── Chips: 4 resolutions -> 4 titles (AC10, never causal — I-A7) ──────────────

describe("AppendsSection — reference chips", () => {
  it("renders a distinct title for each of the 4 resolution states", async () => {
    mockFetchProjectAppends.mockResolvedValue(
      makeResponse({
        entries: [
          makeEntry({
            refs: [
              makeRef({ ref: "REQ-resolved", resolution: "resolved", cycle: "REQ-resolved" }),
              makeRef({ ref: "REQ-ambiguous", resolution: "ambiguous", cycle: null }),
              makeRef({ ref: "REQ-unresolved", resolution: "unresolved", cycle: null }),
              makeRef({ ref: "LL-001", kind: "lesson", resolution: "not_applicable", cycle: null }),
            ],
          }),
        ],
      }),
    );
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByTitle(/cita el ciclo REQ-resolved \(archivado\)/)).toBeTruthy();
      expect(screen.getByTitle(/cita un prefijo que coincide con varios ciclos archivados/)).toBeTruthy();
      expect(screen.getByTitle(/sin ciclo archivado con este nombre/)).toBeTruthy();
      expect(screen.getByTitle(/lección del proyecto/)).toBeTruthy();
    });
  });
});

// ── Per-element warnings ───────────────────────────────────────────────────────

describe("AppendsSection — per-element warnings", () => {
  it('shows the "framework has no such agent" badge when framework_agent_exists is false', async () => {
    mockFetchProjectAppends.mockResolvedValue(
      makeResponse({ entries: [makeEntry({ framework_agent_exists: false })] }),
    );
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("el framework no tiene este agente")).toBeTruthy();
    });
  });

  it('shows the "ilegible" badge and a dash for lines when readable is false', async () => {
    mockFetchProjectAppends.mockResolvedValue(
      makeResponse({
        entries: [makeEntry({ readable: false, size_bytes: null, lines: null, headings: [], refs: [] })],
      }),
    );
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("ilegible")).toBeTruthy();
      expect(screen.getByText("—")).toBeTruthy();
    });
  });
});

// ── <details> body: fetch on open only ─────────────────────────────────────────

describe("AppendsSection — body on demand (AC11, D1)", () => {
  it("does not fetch the layer file while closed, fetches once when opened", async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse());
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    mockFetchLayerFile.mockResolvedValue({
      rel_path: "agents/fixture-agent.append.md",
      name: "fixture-agent.append.md",
      content: "## Fixture heading\nbody",
      size_bytes: 30,
      truncated: false,
      too_large: false,
      binary: false,
    });
    renderSection({ name: "fixture-proj" });

    await waitFor(() => expect(screen.getByText("fixture-agent")).toBeTruthy());
    expect(mockFetchLayerFile).not.toHaveBeenCalled();
    expect(screen.getByText("Fixture heading")).toBeTruthy();

    const summary = screen.getByText("fixture-agent").closest("summary")!;
    fireEvent.click(summary);

    await waitFor(() => expect(mockFetchLayerFile).toHaveBeenCalledTimes(1));
    expect(mockFetchLayerFile).toHaveBeenCalledWith("fixture-proj", "agents/fixture-agent.append.md");
  });
});

// ── States (AC13) ────────────────────────────────────────────────────────────

describe("AppendsSection — states", () => {
  it('shows "path does not exist" for path_missing', async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse({ state: "path_missing", entries: [], empty: true }));
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("La ruta registrada no existe en disco")).toBeTruthy();
      expect(screen.getByText("The registered path does not exist on disk")).toBeTruthy();
    });
  });

  it('shows "no agent adjustments" for no_agents_dir', async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse({ state: "no_agents_dir", entries: [], empty: true }));
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Este proyecto no tiene ajustes de agente")).toBeTruthy();
    });
  });

  it('shows "path unverified" for unverified', async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse({ state: "unverified", entries: [], empty: true }));
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Ruta sin verificar (no absoluta o sin permiso)")).toBeTruthy();
    });
  });

  it("shows the truncated notice when truncated is true", async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse({ truncated: true }));
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText(/Listado incompleto: se omitieron ficheros \(cap 200\)/)).toBeTruthy();
    });
  });
});

// ── Read-only invariant (AC13 / I-A9) ─────────────────────────────────────────

describe("AppendsSection — read-only (adr-007)", () => {
  it("renders zero action buttons", async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse());
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
    renderSection({ name: "fixture-proj" });

    await waitFor(() => expect(screen.getByText("fixture-agent")).toBeTruthy());
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

// ── Registry-path drift note, shared query cache (D3 ENMIENDA-A2) ────────────

function HeaderStandIn({ name }: { name: string }) {
  // Mirrors DetailHeader's own ["registry-path", name] query
  // (ProjectDetailShell.tsx) — same key, same staleTime, so the later
  // AppendsSection mount below reads the cache instead of refetching.
  useQuery({
    queryKey: ["registry-path", name],
    queryFn: () => mockFetchRegistryPathCheck(name),
    staleTime: Infinity,
  });
  return null;
}

describe("AppendsSection — branch_differs note (shared registry-path query)", () => {
  it("shows the branch-copy note and reuses the cached registry-path query (0 extra fetch)", async () => {
    mockFetchProjectAppends.mockResolvedValue(makeResponse());
    mockFetchRegistryPathCheck.mockResolvedValue(
      makeRegistryPathCheck({ status: "branch_differs", head_branch: "test/overrides-drift-badge" }),
    );

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <HeaderStandIn name="fixture-proj" />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(mockFetchRegistryPathCheck).toHaveBeenCalledTimes(1));

    rerender(
      <QueryClientProvider client={queryClient}>
        <AppendsSection name="fixture-proj" />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/copia en rama test\/overrides-drift-badge/)).toBeTruthy();
    });
    expect(mockFetchRegistryPathCheck).toHaveBeenCalledTimes(1);
  });
});
