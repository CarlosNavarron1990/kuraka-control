import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { TriageDoc, TriageListResponse } from "@kuraka-control/contracts";
import { TriageDetailPage } from "./TriageDetailPage.js";

/**
 * TriageDetailPage unit tests. Previously untested (co-located coverage
 * lived only in TriageCard.test.tsx for the list-card component). Story F
 * (REQ-20260903-S7b) changes `rationale` from a `<pre>` to `MarkdownBody` —
 * these tests are scoped to that change and to the doc-not-found / null-
 * rationale paths it touches, not a full route audit.
 */

const mockFetchTriage = vi.fn();

vi.mock("../api/triage.js", () => ({
  fetchTriage: (...args: unknown[]) => mockFetchTriage(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeDoc(overrides: Partial<TriageDoc> = {}): TriageDoc {
  return {
    id: "2026-09-03-fixture",
    project: "fixture-proj",
    source: null,
    date: "2026-09-03",
    decision: null,
    applied: null,
    tags: [],
    findings: [],
    rationale: null,
    ...overrides,
  };
}

function renderDetail(id: string, docs: TriageDoc[]) {
  mockFetchTriage.mockResolvedValue({ docs, empty: docs.length === 0 } satisfies TriageListResponse);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/triage/${id}`]}>
        <Routes>
          <Route path="/triage/:id" element={<TriageDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("TriageDetailPage — rationale renders as markdown", () => {
  it("renders a `##` heading in rationale as an h2, not literal text in a <pre>", async () => {
    const doc = makeDoc({ rationale: "## Decision\n\nBecause fixtures say so." });
    renderDetail(doc.id, [doc]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 2, name: "Decision" })).toBeTruthy();
    });
    expect(document.querySelector("pre")).toBeNull();
    expect(screen.getByText("Because fixtures say so.")).toBeTruthy();
  });

  it("renders nothing for a null rationale (existing behavior preserved)", async () => {
    const doc = makeDoc({ rationale: null });
    renderDetail(doc.id, [doc]);

    await waitFor(() => {
      expect(screen.getByText(doc.project as string)).toBeTruthy();
    });
    expect(screen.queryByText("Decisions & rationale")).toBeNull();
  });

  it("never mounts an <img> for an <img onerror> payload in the rationale", async () => {
    const doc = makeDoc({ rationale: '<img src=x onerror="alert(1)">' });
    renderDetail(doc.id, [doc]);

    await waitFor(() => {
      expect(screen.getByText(/<img/)).toBeTruthy();
    });
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("TriageDetailPage — not found", () => {
  it("renders the not-found panel when no doc matches the id", async () => {
    renderDetail("missing-id", [makeDoc({ id: "some-other-id" })]);

    await waitFor(() => {
      expect(screen.getByText("Triage doc not found")).toBeTruthy();
    });
  });
});
