import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, within, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Cycle } from "@kuraka-control/contracts";
import { RetroTabContent } from "./RetroTabContent.js";

/**
 * RetroTabContent unit tests (Story B / REQ-20260831-S6).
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

function renderRetroTab(props: { name: string; enabled?: boolean }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <RetroTabContent {...props} />
    </QueryClientProvider>,
  );
}

// ── enabled=false: fetch suppressed ──────────────────────────────────────────

describe("RetroTabContent — enabled=false", () => {
  it("does NOT call fetchProjectCycles when enabled is false", async () => {
    mockFetchProjectCycles.mockResolvedValue({ name: "kuraka-control", cycles: [], empty: true });

    renderRetroTab({ name: "kuraka-control", enabled: false });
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

    renderRetroTab({ name: "kuraka-control", enabled: true });
    await Promise.resolve();

    expect(mockFetchProjectCycles).toHaveBeenCalledTimes(1);
  });
});

// ── empty project ─────────────────────────────────────────────────────────────

describe("RetroTabContent — empty project", () => {
  it("renders the bilingual empty state when cycles is empty", async () => {
    mockFetchProjectCycles.mockResolvedValue({ name: "kuraka-control", cycles: [], empty: true });

    renderRetroTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText(/no tiene ciclos archivados/i)).toBeTruthy();
      expect(screen.getByText(/has no archived cycles/i)).toBeTruthy();
    });
  });
});

// ── rows: verdict, empty verdict badge, telemetry dot, branch ────────────────

describe("RetroTabContent — cycle rows", () => {
  it("renders req, date, and branch for a cycle", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-20260801-S6", archived_at: "2026-08-31", branch: "feat/s6" })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("REQ-20260801-S6")).toBeTruthy();
      expect(screen.getByText("2026-08-31")).toBeTruthy();
      expect(screen.getByText("feat/s6")).toBeTruthy();
    });
  });

  it("renders 'Sin veredicto' badge when verdict is empty", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ verdict: "" })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("Sin veredicto")).toBeTruthy();
    });
  });

  it("renders only the first line of a multi-line verdict", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ verdict: "APROBADO\nsegunda línea de contexto" })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("APROBADO")).toBeTruthy();
      expect(screen.queryByText(/segunda línea/)).toBeNull();
    });
  });

  it("renders '—' for a null branch", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ branch: null })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    await waitFor(() => {
      expect(screen.getByText("—")).toBeTruthy();
    });
  });
});

// ── disclosure: expand/collapse the RETRO body, no extra fetch ───────────────

describe("RetroTabContent — disclosure", () => {
  it("toggles aria-expanded and reveals the RETRO body on click, without a second fetch", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-1", retro: "## Retro body\nDetails here." })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    const toggle = await screen.findByRole("button", { name: /REQ-1/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(/Details here/)).toBeNull();

    fireEvent.click(toggle);

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(within(screen.getByRole("region")).getByText(/Details here/)).toBeTruthy();
    expect(mockFetchProjectCycles).toHaveBeenCalledTimes(1);
  });

  it("shows a fallback message when retro is null", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-2", retro: null })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    const toggle = await screen.findByRole("button", { name: /REQ-2/ });
    fireEvent.click(toggle);

    expect(screen.getByText(/Sin cuerpo de RETRO disponible/)).toBeTruthy();
  });
});

// ── RETRO body renders as markdown (REQ-20260903-S7b Story F) ───────────────
// Structure/security guarantees are covered once in lib/markdown.test.tsx —
// these prove RetroTabContent actually pipes `cycle.retro` into MarkdownBody.

describe("RetroTabContent — retro body renders as markdown", () => {
  it("renders a `##` heading in the retro body as an h2, not literal text in a <pre>", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-3", retro: "## Findings\n\nDetails here." })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    const toggle = await screen.findByRole("button", { name: /REQ-3/ });
    fireEvent.click(toggle);

    const region = screen.getByRole("region");
    expect(within(region).getByRole("heading", { level: 2, name: "Findings" })).toBeTruthy();
    expect(region.querySelector("pre")).toBeNull();
  });

  it("never mounts an <img> for an <img onerror> payload in the retro body", async () => {
    mockFetchProjectCycles.mockResolvedValue({
      name: "kuraka-control",
      cycles: [makeCycle({ req: "REQ-4", retro: '<img src=x onerror="alert(1)">' })],
      empty: false,
    });

    renderRetroTab({ name: "kuraka-control" });

    const toggle = await screen.findByRole("button", { name: /REQ-4/ });
    fireEvent.click(toggle);

    expect(within(screen.getByRole("region")).getByText(/<img/)).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });
});
