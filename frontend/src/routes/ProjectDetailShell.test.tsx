import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ProjectDetail, RegistryPathCheck } from "@kuraka-control/contracts";
import { ProjectDetailShell } from "./ProjectDetailShell.js";

/**
 * ProjectDetailShell unit tests — the two S7 additions (Story A tab +
 * Story C header badge). No test fixes a vault-real name/branch (rules/17
 * T9.1 / SCHEMA-FROZEN I-A6) — every fixture below is synthetic.
 */

const mockFetchProjectDetail = vi.fn();
const mockFetchProjectOverrides = vi.fn();
const mockFetchRegistryPathCheck = vi.fn();

vi.mock("../api/projectDetail.js", async () => {
  const actual = await vi.importActual<typeof import("../api/projectDetail.js")>("../api/projectDetail.js");
  return { ...actual, fetchProjectDetail: (...args: unknown[]) => mockFetchProjectDetail(...args) };
});
vi.mock("../api/projectOverrides.js", () => ({
  fetchProjectOverrides: (...args: unknown[]) => mockFetchProjectOverrides(...args),
}));
vi.mock("../api/projectRegistryPath.js", () => ({
  fetchRegistryPathCheck: (...args: unknown[]) => mockFetchRegistryPathCheck(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    name: "fixture-proj",
    path: "/synthetic/fixture-proj",
    stack: "express / react",
    kuraka_version: "0.3.4",
    has_project_layer: true,
    default_mode: "normal",
    status: "active",
    repo_url: null,
    focus_scope: null,
    last_mount: "2026-09-01",
    last_sync: null,
    tags: [],
    governance: "project",
    drift: {
      state: "up_to_date",
      lock_version: "0.3.4",
      vault_version: "0.3.4",
      registry_version: "0.3.4",
      registry_matches_lock: true,
    },
    config: null,
    ...overrides,
  };
}

function makeRegistryCheck(overrides: Partial<RegistryPathCheck> = {}): RegistryPathCheck {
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

function renderShell(name: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/projects/${name}`]}>
        <Routes>
          <Route path="/projects/:name" element={<ProjectDetailShell />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ProjectDetailShell — tab Agentes", () => {
  it("clicking the Agentes tab mounts AgentsTabContent and fetches its own overrides query", async () => {
    mockFetchProjectDetail.mockResolvedValue(makeProject());
    mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryCheck());
    mockFetchProjectOverrides.mockResolvedValue({ name: "fixture-proj", platforms: [], empty: true });

    renderShell("fixture-proj");

    const tab = await screen.findByRole("button", { name: "Agentes" });
    fireEvent.click(tab);

    await waitFor(() => {
      expect(mockFetchProjectOverrides).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Este proyecto no tiene overrides")).toBeTruthy();
    });
  });
});

describe("ProjectDetailShell — registry-path badge", () => {
  it("renders the RegistryPathBadge in the header via its own lazy query, independent of the active tab", async () => {
    mockFetchProjectDetail.mockResolvedValue(makeProject());
    mockFetchRegistryPathCheck.mockResolvedValue(
      makeRegistryCheck({
        status: "branch_differs",
        head_branch: "test/x",
        last_backup_branch: "feat/y",
      }),
    );

    renderShell("fixture-proj");

    await waitFor(() => {
      expect(mockFetchRegistryPathCheck).toHaveBeenCalledTimes(1);
      expect(screen.getByText("copia en rama test/x · último respaldo desde feat/y")).toBeTruthy();
    });

    // The badge's query is independent of AgentsTabContent's — it never
    // mounted (default tab is "config"), yet the badge already fetched.
    expect(mockFetchProjectOverrides).not.toHaveBeenCalled();
  });
});
