import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ProjectAppendsResponse, ProjectOverridesResponse, RegistryPathCheck } from "@kuraka-control/contracts";
import { AgentsTabContent } from "./AgentsTabContent.js";

/**
 * AgentsTabContent unit tests — the container that mounts the jade
 * AppendsSection before the gold OverridesSection (Story A /
 * REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §5 ENMIENDA-F1). Per
 * §10 this file carries the 3 container-level cases; the 6 pre-existing
 * gold-section cases moved to OverridesSection.test.tsx, and the jade
 * section's own cases live in AppendsSection.test.tsx. No test fixes a
 * vault-real count/name (rules/17 T9.1 / SCHEMA-FROZEN I-A6) — every
 * fixture below is synthetic.
 */

const mockFetchProjectAppends = vi.fn();
const mockFetchProjectOverrides = vi.fn();
const mockFetchRegistryPathCheck = vi.fn();

vi.mock("../api/projectAppends.js", () => ({
  fetchProjectAppends: (...args: unknown[]) => mockFetchProjectAppends(...args),
}));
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

function makeAppendsResponse(overrides: Partial<ProjectAppendsResponse> = {}): ProjectAppendsResponse {
  return {
    name: "fixture-proj",
    registered_path: "/synthetic/fixture-proj",
    state: "no_agents_dir",
    entries: [],
    empty: true,
    truncated: false,
    ...overrides,
  };
}

function makeOverridesResponse(overrides: Partial<ProjectOverridesResponse> = {}): ProjectOverridesResponse {
  return { name: "fixture-proj", platforms: [], empty: true, ...overrides };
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

function mockHappyPath() {
  mockFetchProjectAppends.mockResolvedValue(makeAppendsResponse());
  mockFetchProjectOverrides.mockResolvedValue(makeOverridesResponse());
  mockFetchRegistryPathCheck.mockResolvedValue(makeRegistryPathCheck());
}

function renderTab(props: { name: string; enabled?: boolean }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AgentsTabContent {...props} />
    </QueryClientProvider>,
  );
}

describe("AgentsTabContent — jade before gold (§1 D1 frozen order)", () => {
  it("renders the jade section's empty state before the gold section's", async () => {
    mockHappyPath();
    const { container } = renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Este proyecto no tiene ajustes de agente")).toBeTruthy();
      expect(screen.getByText("Este proyecto no tiene overrides")).toBeTruthy();
    });

    const jadeIdx = container.innerHTML.indexOf("Este proyecto no tiene ajustes de agente");
    const goldIdx = container.innerHTML.indexOf("Este proyecto no tiene overrides");
    expect(jadeIdx).toBeGreaterThan(-1);
    expect(jadeIdx).toBeLessThan(goldIdx);
  });
});

describe("AgentsTabContent — two GovernanceBadge pills", () => {
  it("renders one jade badge and one gold badge, each owned by its section", async () => {
    mockHappyPath();
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("jade")).toBeTruthy();
      expect(screen.getByText("gold")).toBeTruthy();
    });
  });
});

describe("AgentsTabContent — both queries are lazy", () => {
  it("fetches neither while disabled, then fetches each exactly once when enabled", async () => {
    mockHappyPath();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <AgentsTabContent name="fixture-proj" enabled={false} />
      </QueryClientProvider>,
    );
    await Promise.resolve();
    expect(mockFetchProjectAppends).not.toHaveBeenCalled();
    expect(mockFetchProjectOverrides).not.toHaveBeenCalled();

    rerender(
      <QueryClientProvider client={queryClient}>
        <AgentsTabContent name="fixture-proj" enabled={true} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(mockFetchProjectAppends).toHaveBeenCalledTimes(1);
      expect(mockFetchProjectOverrides).toHaveBeenCalledTimes(1);
    });
  });
});
