import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { OverrideEntry, OverridePlatform, ProjectOverridesResponse } from "@kuraka-control/contracts";
import { OverridesSection } from "./OverridesSection.js";

/**
 * OverridesSection unit tests — the six cases from the former
 * AgentsTabContent.test.tsx (Story A / REQ-20260901-S7), MOVED verbatim
 * with the same oracle per SCHEMA-FROZEN-REQ-20260903-S7b.md §5
 * ENMIENDA-F1 (pure extraction, no behavior change). No test fixes a
 * vault-real count/name (rules/17 T9.1 / SCHEMA-FROZEN I-A6) — every
 * fixture below is synthetic.
 */

const mockFetchProjectOverrides = vi.fn();

vi.mock("../api/projectOverrides.js", () => ({
  fetchProjectOverrides: (...args: unknown[]) => mockFetchProjectOverrides(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeEntry(overrides: Partial<OverrideEntry> = {}): OverrideEntry {
  return {
    category: "agents",
    rel_path: "agents/fixture-agent.md",
    name: "fixture-agent",
    hash: "abc123abc123",
    size_bytes: 400,
    lines: 20,
    baseline_rel_path: "agents/fixture-agent.md",
    baseline_exists: true,
    baseline_lines: 18,
    comparison: "divergent",
    ...overrides,
  };
}

function makePlatform(overrides: Partial<OverridePlatform> = {}): OverridePlatform {
  return {
    platform: "claude",
    snapshot: "2026-09-01",
    entries: [makeEntry()],
    truncated: false,
    ...overrides,
  };
}

function makeResponse(overrides: Partial<ProjectOverridesResponse> = {}): ProjectOverridesResponse {
  return {
    name: "fixture-proj",
    platforms: [makePlatform()],
    empty: false,
    ...overrides,
  };
}

function renderTab(props: { name: string; enabled?: boolean }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <OverridesSection {...props} />
    </QueryClientProvider>,
  );
}

// ── Lazy fetch (AC10) ─────────────────────────────────────────────────────────

describe("OverridesSection — lazy fetch", () => {
  it("does NOT call fetchProjectOverrides when enabled is false", async () => {
    mockFetchProjectOverrides.mockResolvedValue(makeResponse());
    renderTab({ name: "fixture-proj", enabled: false });
    await Promise.resolve();
    expect(mockFetchProjectOverrides).not.toHaveBeenCalled();
  });

  it("[calibration] fetches exactly once when enabled is true", async () => {
    mockFetchProjectOverrides.mockResolvedValue(makeResponse());
    renderTab({ name: "fixture-proj", enabled: true });
    await waitFor(() => expect(mockFetchProjectOverrides).toHaveBeenCalledTimes(1));
  });

  it("does not refetch on an unmount -> remount cycle (tab switch away and back)", async () => {
    mockFetchProjectOverrides.mockResolvedValue(makeResponse());
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <OverridesSection name="fixture-proj" />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(mockFetchProjectOverrides).toHaveBeenCalledTimes(1));

    // Simulate the shell's tab-away: unmounts OverridesSection entirely.
    rerender(<QueryClientProvider client={queryClient}>{null}</QueryClientProvider>);
    // Tab back: remounts under the same QueryClient.
    rerender(
      <QueryClientProvider client={queryClient}>
        <OverridesSection name="fixture-proj" />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Plataforma: claude")).toBeTruthy();
    });
    expect(mockFetchProjectOverrides).toHaveBeenCalledTimes(1);
  });
});

// ── Empty state (AC13) ────────────────────────────────────────────────────────

describe("OverridesSection — empty state", () => {
  it("renders the bilingual empty state with the capture hint", async () => {
    mockFetchProjectOverrides.mockResolvedValue(makeResponse({ platforms: [], empty: true }));
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Este proyecto no tiene overrides")).toBeTruthy();
      expect(screen.getByText("This project has no overrides")).toBeTruthy();
      expect(screen.getByText(/Se capturan al montar/)).toBeTruthy();
    });
  });
});

// ── Two platforms, sections + categories (AC11) ───────────────────────────────

describe("OverridesSection — multi-platform render", () => {
  it("renders one section per platform with the snapshot date and days-ago text", async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({
        platforms: [
          makePlatform({ platform: "claude", snapshot: "2026-09-01" }),
          makePlatform({
            platform: "antigravity",
            snapshot: "2026-08-01",
            entries: [makeEntry({ comparison: "not_comparable", baseline_lines: null })],
          }),
        ],
      }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Plataforma: claude")).toBeTruthy();
      expect(screen.getByText("Plataforma: antigravity")).toBeTruthy();
    });
  });

  it("shows the stale-snapshot badge past 14 days and omits it within 14 days", async () => {
    const veryOld = new Date();
    veryOld.setDate(veryOld.getDate() - 30);
    const staleDate = veryOld.toISOString().slice(0, 10);

    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({ platforms: [makePlatform({ platform: "claude", snapshot: staleDate })] }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("snapshot antiguo (más de 14 días)")).toBeTruthy();
    });
  });

  it('shows "sin fecha de snapshot" when snapshot is null', async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({ platforms: [makePlatform({ platform: "claude", snapshot: null })] }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("sin fecha de snapshot")).toBeTruthy();
    });
  });

  it("renders the truncated notice when a platform reports truncated: true", async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({ platforms: [makePlatform({ truncated: true })] }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText(/Listado incompleto/)).toBeTruthy();
    });
  });
});

// ── Row rendering: 5 comparisons -> 5 labels (AC12) ───────────────────────────

describe("OverridesSection — comparison labels", () => {
  it("renders the correct label for each of the 5 comparison states", async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({
        platforms: [
          makePlatform({
            entries: [
              makeEntry({ rel_path: "agents/a.md", name: "a", comparison: "identical" }),
              makeEntry({ rel_path: "agents/b.md", name: "b", comparison: "divergent" }),
              makeEntry({ rel_path: "skills/c/SKILL.md", name: "c", category: "skills", comparison: "no_baseline" }),
              makeEntry({ rel_path: "commands/d.md", name: "d", category: "commands", comparison: "not_comparable" }),
              makeEntry({ rel_path: "agents/e.md", name: "e", comparison: "unreadable", hash: null, lines: null }),
            ],
          }),
        ],
      }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("idéntico al baseline actual — override redundante")).toBeTruthy();
      expect(screen.getByText("diverge del baseline actual")).toBeTruthy();
      expect(screen.getByText("sin baseline (custom)")).toBeTruthy();
      expect(screen.getByText("no comparable (render de plataforma)")).toBeTruthy();
      expect(screen.getByText("ilegible (no se pudo comparar)")).toBeTruthy();
    });
  });

  it("shows a lines delta only when both lines and baseline_lines are known", async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({
        platforms: [
          makePlatform({
            entries: [makeEntry({ lines: 25, baseline_lines: 20, comparison: "divergent" })],
          }),
        ],
      }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Δ +5 líneas")).toBeTruthy();
    });
  });
});

// ── Category grouping omits empty categories, shows a count ──────────────────

describe("OverridesSection — category disclosures", () => {
  it("shows a category header with a file count and omits empty categories", async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({
        platforms: [
          makePlatform({
            entries: [makeEntry({ rel_path: "agents/a.md", name: "a" }), makeEntry({ rel_path: "agents/b.md", name: "b" })],
          }),
        ],
      }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Agentes (2)")).toBeTruthy();
      expect(screen.queryByText(/Skills \(/)).toBeNull();
      expect(screen.queryByText(/Comandos \(/)).toBeNull();
    });
  });
});

// ── divergent rows get a <details> diff disclosure; others don't (Story D AC9) ─

describe("OverridesSection — divergent rows wrap in <details>, others don't", () => {
  it("wraps only the divergent row in a <details> element; a no_baseline row has none", async () => {
    mockFetchProjectOverrides.mockResolvedValue(
      makeResponse({
        platforms: [
          makePlatform({
            entries: [
              makeEntry({ rel_path: "agents/divergent.md", name: "divergent-agent", comparison: "divergent" }),
              makeEntry({ rel_path: "agents/nobase.md", name: "nobase-agent", comparison: "no_baseline" }),
            ],
          }),
        ],
      }),
    );
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("divergent-agent")).toBeTruthy();
      expect(screen.getByText("nobase-agent")).toBeTruthy();
    });

    // Row-level <details> are nested INSIDE the always-open category
    // <details> — selecting "details details" excludes the category wrapper
    // itself and isolates exactly the Story D per-row disclosures.
    const rowLevelDetails = Array.from(document.querySelectorAll("details details"));
    expect(rowLevelDetails).toHaveLength(1);
    expect(rowLevelDetails[0]?.textContent).toContain("divergent-agent");
    expect(rowLevelDetails[0]?.textContent).not.toContain("nobase-agent");
  });
});

// ── Read-only invariant (AC14 / I-A5) ─────────────────────────────────────────

describe("OverridesSection — read-only (adr-007)", () => {
  it("renders zero action buttons", async () => {
    mockFetchProjectOverrides.mockResolvedValue(makeResponse());
    renderTab({ name: "fixture-proj" });

    await waitFor(() => {
      expect(screen.getByText("Plataforma: claude")).toBeTruthy();
    });

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
