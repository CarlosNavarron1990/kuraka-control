import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AylluDoc } from "@kuraka-control/contracts";
import { PromptViewer } from "./PromptViewer.js";

/**
 * PromptViewer view-mode toggle (REQ-20260903-S7b Story F). The dialog
 * contract (aria-modal, focus-on-open, Escape) and the frozen S3.18
 * "raw content verbatim" test stay in GraphCanvas.test.tsx — untouched.
 * These tests cover the NEW "Crudo" / "Renderizado" toggle only.
 */

const mockUseAylluDoc = vi.fn();

vi.mock("../../api/ayllu.js", () => ({
  useAylluDoc: (...args: unknown[]) => mockUseAylluDoc(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderViewer(doc: AylluDoc) {
  mockUseAylluDoc.mockReturnValue({ data: doc, isLoading: false, isError: false });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <PromptViewer kind={doc.kind} id={doc.id} onClose={() => {}} />
    </QueryClientProvider>,
  );
}

describe("PromptViewer — default view is raw, verbatim", () => {
  it("shows the raw pre element by default, with the toggle set to 'Crudo'", () => {
    const doc: AylluDoc = { kind: "agent", id: "backend-developer", raw: "# body\n\nverbatim." };
    renderViewer(doc);

    expect(screen.getByTestId("prompt-raw").textContent).toBe(doc.raw);
    expect(screen.getByRole("button", { name: "Crudo" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Renderizado" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});

describe("PromptViewer — toggling to 'Renderizado'", () => {
  it("switches to a markdown render and back to raw on toggle click", () => {
    const doc: AylluDoc = { kind: "agent", id: "backend-developer", raw: "# body\n\nverbatim." };
    renderViewer(doc);

    fireEvent.click(screen.getByRole("button", { name: "Renderizado" }));

    expect(screen.getByRole("heading", { level: 1, name: "body" })).toBeTruthy();
    expect(screen.queryByTestId("prompt-raw")).toBeNull();
    expect(screen.getByRole("button", { name: "Renderizado" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Crudo" }));

    expect(screen.getByTestId("prompt-raw").textContent).toBe(doc.raw);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("never mounts an <img> for an <img onerror> payload in rendered mode", () => {
    const doc: AylluDoc = { kind: "agent", id: "backend-developer", raw: '<img src=x onerror="alert(1)">' };
    renderViewer(doc);

    fireEvent.click(screen.getByRole("button", { name: "Renderizado" }));

    expect(screen.getByText(/<img/)).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });
});
