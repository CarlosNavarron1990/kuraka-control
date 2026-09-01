import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Cycle } from "@kuraka-control/contracts";
import { RetroTabContent } from "./RetroTabContent.js";
import { TelemetryTabContent } from "./TelemetryTabContent.js";

/**
 * Cross-tab query-sharing regression test (code review fix, S6 Finding 1).
 *
 * ProjectDetailShell mounts RETRO / Telemetría CONDITIONALLY — switching
 * tabs unmounts the previous one and mounts the next
 * (ProjectDetailShell.tsx:237-242), it does not keep both mounted. Neither
 * component's own QueryClient (this test's, or the app's in main.tsx) sets
 * a `staleTime`, so the fix lives at the query call site: both
 * RetroTabContent and TelemetryTabContent set `staleTime: Infinity` on
 * their shared `["project-cycles", name]` query (RetroTabContent.tsx,
 * TelemetryTabContent.tsx). Without it, react-query's zero-staleTime
 * default treats a remount as stale and refetches the ~2.2 MB payload on
 * every tab switch — react-query's concurrent-fetch dedup does not cover
 * this because the two mounts are sequential, not concurrent.
 *
 * No test previously exercised the unmount → remount sequence: the
 * existing per-component tests each mount only their own component once.
 */

const mockFetchProjectCycles = vi.fn();

vi.mock("../api/projectCycles.js", () => ({
  fetchProjectCycles: (...args: unknown[]) => mockFetchProjectCycles(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeCycle(overrides: Partial<Cycle> = {}): Cycle {
  return {
    req: "REQ-fixture",
    archived_at: "2026-08-01",
    verdict: "",
    has_telemetry: true,
    branch: null,
    suite_version: null,
    retro: "body",
    telemetry: { runs: [] },
    ...overrides,
  };
}

type ActiveTab = "retro" | "telemetry";

/** Mirrors ProjectDetailShell's conditional tab mount (never both at once). */
function TabHost({ activeTab, name }: { activeTab: ActiveTab; name: string }) {
  return (
    <>
      {activeTab === "retro" && <RetroTabContent name={name} />}
      {activeTab === "telemetry" && <TelemetryTabContent name={name} />}
    </>
  );
}

describe("Cross-tab query sharing (RETRO <-> Telemetría)", () => {
  it("fetches project-cycles ONCE across a RETRO -> Telemetría tab switch", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-1" })],
      empty: false,
    });

    // A single QueryClient shared across the switch, as the app has via
    // QueryClientProvider in main.tsx — retry:false only (no staleTime
    // override here), so the fix must come from the query call sites.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <TabHost activeTab="retro" name="kuraka-control" />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(mockFetchProjectCycles).toHaveBeenCalledTimes(1);
    });

    // Simulate the shell's tab click: unmounts RetroTabContent, mounts
    // TelemetryTabContent under the SAME QueryClient.
    rerender(
      <QueryClientProvider client={queryClient}>
        <TabHost activeTab="telemetry" name="kuraka-control" />
      </QueryClientProvider>,
    );

    // Give react-query a tick to settle after the remount, then assert the
    // fetch count is still 1 — this is the assertion that fails (2) without
    // `staleTime: Infinity` on the two useQuery calls. Calibrated by
    // temporarily removing `staleTime: Infinity` from RetroTabContent.tsx
    // and TelemetryTabContent.tsx: this test then fails with "called 2
    // times", confirming it can actually detect the regression; restored
    // before landing this fix.
    await waitFor(() => {
      expect(mockFetchProjectCycles).toHaveBeenCalledTimes(1);
    });
  });
});
