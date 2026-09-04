import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { DiffHunk, OverrideDiffResponse } from "@kuraka-control/contracts";
import { OverrideDiffView, DIFF_LINE_DISPLAY_MAP } from "./OverrideDiffView.js";

/**
 * OverrideDiffView unit tests (Story D / REQ-20260903-S7b AC8). No test
 * fixes a vault-real count/name (I-A6 / rules/17 T9.1) — every fixture is
 * synthetic.
 */

const mockFetchOverrideDiff = vi.fn();

vi.mock("../api/overrideDiff.js", () => ({
  fetchOverrideDiff: (...args: unknown[]) => mockFetchOverrideDiff(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeHunk(overrides: Partial<DiffHunk> = {}): DiffHunk {
  return {
    old_start: 10,
    old_lines: 3,
    new_start: 10,
    new_lines: 4,
    lines: [
      { kind: "context", text: "unchanged line" },
      { kind: "del", text: "old line" },
      { kind: "add", text: "new line" },
    ],
    ...overrides,
  };
}

function makeResponse(overrides: Partial<OverrideDiffResponse> = {}): OverrideDiffResponse {
  return {
    name: "fixture-proj",
    platform: "claude",
    rel_path: "agents/fixture-agent.md",
    baseline_rel_path: "agents/fixture-agent.md",
    comparison: "divergent",
    baseline_lines: 18,
    override_lines: 20,
    hunks: [makeHunk()],
    truncated: false,
    empty: false,
    ...overrides,
  };
}

function renderView(props: { name?: string; platform?: string; relPath?: string; open: boolean }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <OverrideDiffView
        name={props.name ?? "fixture-proj"}
        platform={props.platform ?? "claude"}
        relPath={props.relPath ?? "agents/fixture-agent.md"}
        open={props.open}
      />
    </QueryClientProvider>,
  );
}

// ── Fetch gating: enabled === open ───────────────────────────────────────────

describe("OverrideDiffView — fetch gating (enabled: open)", () => {
  it("does not call fetchOverrideDiff when open is false", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse());
    renderView({ open: false });
    await Promise.resolve();
    expect(mockFetchOverrideDiff).not.toHaveBeenCalled();
  });

  it("[calibration] calls fetchOverrideDiff exactly once when open is true", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse());
    renderView({ open: true });
    await waitFor(() => expect(mockFetchOverrideDiff).toHaveBeenCalledTimes(1));
  });
});

// ── Hunk rendering: header + sign-in-text + color tokens ────────────────────

describe("OverrideDiffView — hunk header and line rendering", () => {
  it("renders the unified-diff header with the U+2212 minus sign", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ hunks: [makeHunk({ old_start: 10, old_lines: 3, new_start: 10, new_lines: 4 })] }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("@@ −10,3 +10,4 @@")).toBeTruthy();
    });
  });

  it("renders each line's sign IN the text (not color-only) per WCAG 1.4.1", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse());
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("+new line")).toBeTruthy();
      expect(screen.getByText("−old line")).toBeTruthy();
    });
  });

  it("exposes the display-map with the frozen per-kind colors (LL-009)", () => {
    expect(DIFF_LINE_DISPLAY_MAP.add.color).toBe("var(--jade)");
    expect(DIFF_LINE_DISPLAY_MAP.del.color).toBe("var(--accent)");
    expect(DIFF_LINE_DISPLAY_MAP.context.color).toBe("var(--text-3)");
  });

  it("renders the bilingual legend", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse());
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText(/\+ solo en el override · − solo en el vault/)).toBeTruthy();
    });
  });
});

// ── State panels: truncated / identical / no_baseline / not_comparable / unreadable ──

describe("OverrideDiffView — state panels", () => {
  it("shows the truncated notice when truncated: true", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ truncated: true }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText(/Diff incompleto: supera la cota/)).toBeTruthy();
    });
  });

  it("shows the not-computed panel (not the incomplete-diff one) when truncated AND empty (input cap, F4)", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ truncated: true, empty: true, hunks: [] }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText(/Diff no calculado: los dos ficheros suman más de 4000 líneas/)).toBeTruthy();
    });
    expect(screen.queryByText(/Diff incompleto: supera la cota/)).toBeNull();
    expect(screen.queryByText(/@@/)).toBeNull();
    expect(screen.queryByText(/\+ solo en el override/)).toBeNull();
  });

  it("shows the identical panel and renders no hunks", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ comparison: "identical", hunks: [], empty: true }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("Sin diferencias con el baseline actual")).toBeTruthy();
    });
    expect(screen.queryByText(/@@/)).toBeNull();
  });

  it("shows the no-baseline panel for comparison: no_baseline", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ comparison: "no_baseline", hunks: [], empty: true }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("Sin baseline contra el que comparar")).toBeTruthy();
    });
  });

  it("shows the same no-baseline panel for comparison: not_comparable", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ comparison: "not_comparable", hunks: [], empty: true }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("Sin baseline contra el que comparar")).toBeTruthy();
    });
  });

  it("shows the unreadable panel for comparison: unreadable", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse({ comparison: "unreadable", hunks: [], empty: true }));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("No se pudo leer uno de los dos ficheros")).toBeTruthy();
    });
  });

  it("shows the loading panel before the query resolves", async () => {
    mockFetchOverrideDiff.mockReturnValue(new Promise(() => {}));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText("Calculando diferencias…")).toBeTruthy();
    });
  });

  it("shows an error panel when the fetch rejects", async () => {
    mockFetchOverrideDiff.mockRejectedValue(new Error("boom"));
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText(/No se pudo calcular el diff/)).toBeTruthy();
    });
  });
});

// ── Read-only invariant ───────────────────────────────────────────────────────

describe("OverrideDiffView — read-only (adr-007)", () => {
  it("renders zero action buttons", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeResponse());
    renderView({ open: true });

    await waitFor(() => {
      expect(screen.getByText(/@@/)).toBeTruthy();
    });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
