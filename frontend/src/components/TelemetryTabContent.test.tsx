import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Cycle, CycleRun } from "@kuraka-control/contracts";
import { TelemetryTabContent } from "./TelemetryTabContent.js";

/**
 * TelemetryTabContent unit tests (Story C / REQ-20260831-S6).
 * No test fixes a vault-real count (rules/17 T9.1 / SCHEMA-FROZEN I-11) —
 * fixtures below are small and synthetic.
 */

const mockFetchProjectCycles = vi.fn();

vi.mock("../api/projectCycles.js", () => ({
  fetchProjectCycles: (...args: unknown[]) => mockFetchProjectCycles(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeRun(overrides: Partial<CycleRun> = {}): CycleRun {
  return { phase: "1", agent: "backend-developer", total_tokens: 1000, budget_ok: true, ...overrides };
}

function makeCycle(overrides: Partial<Cycle> = {}): Cycle {
  return {
    req: "REQ-fixture",
    archived_at: "2026-08-01",
    verdict: "",
    has_telemetry: false,
    branch: null,
    suite_version: null,
    retro: null,
    telemetry: null,
    ...overrides,
  };
}

function renderTelemetryTab(props: { name: string; enabled?: boolean }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TelemetryTabContent {...props} />
    </QueryClientProvider>,
  );
}

// ── enabled=false: fetch suppressed ──────────────────────────────────────────

describe("TelemetryTabContent — enabled=false", () => {
  it("does NOT call fetchProjectCycles when enabled is false", async () => {
    mockFetchProjectCycles.mockResolvedValue({ name: "kuraka-control", cycles: [], empty: true });

    renderTelemetryTab({ name: "kuraka-control", enabled: false });
    // Flush pending microtasks before asserting the negative — sibling
    // tests need waitFor/findBy because the fetch lands asynchronously, so
    // an assertion made synchronously right after render() could close its
    // window before a wrongly-fired fetch would land (code review fix, S6).
    await Promise.resolve();

    expect(mockFetchProjectCycles).not.toHaveBeenCalled();
  });

  // Calibration twin (code review fix, S6): same wait shape, but
  // enabled=true — proves the assertion window above is actually capable
  // of observing a call, not just always-empty.
  it("[calibration] DOES call fetchProjectCycles when enabled is true", async () => {
    mockFetchProjectCycles.mockResolvedValue({ name: "kuraka-control", cycles: [], empty: true });

    renderTelemetryTab({ name: "kuraka-control", enabled: true });
    await Promise.resolve();

    expect(mockFetchProjectCycles).toHaveBeenCalledTimes(1);
  });
});

// ── empty project vs. no-telemetry-but-has-cycles (distinct states, D4/C4) ───

describe("TelemetryTabContent — empty states", () => {
  it("renders the bilingual empty-project state when cycles is empty", async () => {
    mockFetchProjectCycles.mockResolvedValue({ name: "kuraka-control", cycles: [], empty: true });

    renderTelemetryTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText(/no tiene ciclos archivados/i)).toBeTruthy();
      expect(screen.getByText(/has no archived cycles/i)).toBeTruthy();
    });
  });

  it("renders the distinct no-telemetry message when cycles exist but none has telemetry", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ has_telemetry: false, telemetry: null })],
      empty: false,
    });

    renderTelemetryTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText(/Ningún ciclo de este proyecto tiene telemetría/i)).toBeTruthy();
    });
  });
});

// ── overview metric strip with visible denominator ────────────────────────────

describe("TelemetryTabContent — overview metrics", () => {
  it("shows the budget_ok percent with its visible denominator, not over total runs", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [
        makeCycle({
          req: "REQ-1",
          has_telemetry: true,
          telemetry: {
            runs: [
              makeRun({ budget_ok: true }),
              makeRun({ budget_ok: true }),
              makeRun({ budget_ok: undefined }),
            ],
          },
        }),
      ],
      empty: false,
    });

    renderTelemetryTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("100%")).toBeTruthy();
      expect(screen.getByText(/2 de 2 runs/)).toBeTruthy();
    });
  });

  it("shows 'Sin dato' when no run in any cycle reports budget_ok", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [
        makeCycle({
          req: "REQ-1",
          has_telemetry: true,
          telemetry: { runs: [makeRun({ budget_ok: undefined })] },
        }),
      ],
      empty: false,
    });

    renderTelemetryTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("Sin dato")).toBeTruthy();
    });
  });
});

// ── phase bars for the selected cycle, ENMIENDA-2 no-runs state ──────────────

describe("TelemetryTabContent — phase bars", () => {
  it("renders a bar labelled with the run's phase for the default-selected cycle", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [
        makeCycle({
          req: "REQ-1",
          has_telemetry: true,
          telemetry: { runs: [makeRun({ phase: "5.5", total_tokens: 4200 })] },
        }),
      ],
      empty: false,
    });

    renderTelemetryTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("Fase 5.5")).toBeTruthy();
    });
  });

  it("shows the bilingual 'Sin runs registrados' state for an ENMIENDA-2 cycle (telemetry non-null, runs: [])", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-1", has_telemetry: true, telemetry: { runs: [] } })],
      empty: false,
    });

    renderTelemetryTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("Sin runs registrados")).toBeTruthy();
      expect(screen.getByText("No runs recorded")).toBeTruthy();
    });
  });

  it("switches the displayed phase bars when a different cycle is selected", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [
        makeCycle({
          req: "REQ-1",
          archived_at: "2026-08-02",
          has_telemetry: true,
          telemetry: { runs: [makeRun({ phase: "1" })] },
        }),
        makeCycle({
          req: "REQ-2",
          archived_at: "2026-08-01",
          has_telemetry: true,
          telemetry: { runs: [makeRun({ phase: "9" })] },
        }),
      ],
      empty: false,
    });

    renderTelemetryTab({ name: "kuraka-control" });

    const select = await screen.findByLabelText("Ciclo");
    expect(screen.getByText("Fase 1")).toBeTruthy();

    fireEvent.change(select, { target: { value: "REQ-2" } });

    await waitFor(() => {
      expect(screen.getByText("Fase 9")).toBeTruthy();
      expect(screen.queryByText("Fase 1")).toBeNull();
    });
  });
});
