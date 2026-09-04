import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { OverrideEntry } from "@kuraka-control/contracts";
import { DivergentOverrideRow } from "./DivergentOverrideRow.js";

/**
 * DivergentOverrideRow unit tests (Story D / REQ-20260903-S7b AC9): a
 * divergent row wraps in `<details>`; the diff view fetches only on open,
 * and reopening after a close does not refetch (queryClient cache, same
 * pattern as OverridesSection's tab-switch test).
 */

const mockFetchOverrideDiff = vi.fn();

vi.mock("../api/overrideDiff.js", () => ({
  fetchOverrideDiff: (...args: unknown[]) => mockFetchOverrideDiff(...args),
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

function renderRow() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <DivergentOverrideRow name="fixture-proj" platform="claude" entry={makeEntry()} />
    </QueryClientProvider>,
  );
}

function makeDiffResponse() {
  return {
    name: "fixture-proj",
    platform: "claude",
    rel_path: "agents/fixture-agent.md",
    baseline_rel_path: "agents/fixture-agent.md",
    comparison: "divergent" as const,
    baseline_lines: 18,
    override_lines: 20,
    hunks: [],
    truncated: false,
    empty: true,
  };
}

describe("DivergentOverrideRow — closed by default, zero fetch", () => {
  it("does not call fetchOverrideDiff before the details element is opened", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeDiffResponse());
    renderRow();
    await Promise.resolve();
    expect(mockFetchOverrideDiff).not.toHaveBeenCalled();
  });
});

describe("DivergentOverrideRow — open fetches once; close/reopen does not refetch", () => {
  it("fetches exactly once on open, and does not refetch on close then reopen", async () => {
    mockFetchOverrideDiff.mockResolvedValue(makeDiffResponse());
    renderRow();

    const details = document.querySelector("details");
    expect(details).toBeTruthy();
    if (!details) throw new Error("unreachable");

    // Act — open
    details.open = true;
    fireEvent(details, new Event("toggle"));
    await waitFor(() => expect(mockFetchOverrideDiff).toHaveBeenCalledTimes(1));

    // Act — close, then reopen
    details.open = false;
    fireEvent(details, new Event("toggle"));
    details.open = true;
    fireEvent(details, new Event("toggle"));

    // Assert — no second fetch (query cache, staleTime: Infinity)
    await new Promise((r) => setTimeout(r, 0));
    expect(mockFetchOverrideDiff).toHaveBeenCalledTimes(1);
  });
});

describe("DivergentOverrideRow — renders the underlying OverrideRow as the summary", () => {
  it("shows the entry's name inside the summary at all times", () => {
    renderRow();
    expect(screen.getByText("fixture-agent")).toBeTruthy();
  });
});
