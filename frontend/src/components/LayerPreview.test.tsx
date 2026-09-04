import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LayerFileResponse } from "@kuraka-control/contracts";
import { LayerPreview } from "./LayerPreview.js";

/**
 * LayerPreview unit tests (AC F13 — story REQ-20260624-S4b;
 * markdown rendering — REQ-20260903-S7b-E, freeze §1 D6 / §7 I-E1..I-E5).
 * Covers:
 *   - nothing-selected hint when selectedRel is null
 *   - `.md` content rendered as markdown (heading role)
 *   - non-`.md` content still rendered verbatim in <pre>
 *   - `<img onerror>` never becomes an <img> node; text stays visible
 *   - `javascript:` links are emptied by the default urlTransform
 *   - remote `![t](http://...)` images never load — text placeholder only
 *   - too-large state when too_large is true
 *   - binary state when binary is true
 *   - forbidden state when ForbiddenError is thrown
 *   - not-found state when LayerNotFoundError is thrown
 */

// Hoist the mock so it runs before imports
const mockFetchLayerFile = vi.fn();

vi.mock("../api/projectLayer.js", () => ({
  fetchLayerFile: (...args: unknown[]) => mockFetchLayerFile(...args),
  ForbiddenError: class ForbiddenError extends Error {
    readonly name = "ForbiddenError";
    constructor(rel: string) {
      super(`Access forbidden for path: ${rel}`);
    }
  },
  LayerNotFoundError: class LayerNotFoundError extends Error {
    readonly name = "LayerNotFoundError";
    constructor(rel: string) {
      super(`Layer file not found: ${rel}`);
    }
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeFileResponse(overrides: Partial<LayerFileResponse> = {}): LayerFileResponse {
  return {
    rel_path: "conventions/typescript.md",
    name: "typescript.md",
    content: "# TypeScript conventions",
    size_bytes: 1234,
    truncated: false,
    too_large: false,
    binary: false,
    ...overrides,
  };
}

function renderPreview(selectedRel: string | null) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LayerPreview name="kuraka-control" selectedRel={selectedRel} />
    </QueryClientProvider>,
  );
}

// ── Nothing selected ──────────────────────────────────────────────────────────

describe("LayerPreview — nothing selected", () => {
  it("renders 'Select a file to preview' hint when selectedRel is null", () => {
    renderPreview(null);
    expect(screen.getByText("Select a file to preview")).toBeTruthy();
  });
});

// ── Content — `.md` renders as markdown (I-E4) ──────────────────────────────

describe("LayerPreview — markdown content (.md)", () => {
  it("renders a `#` heading as an h1, not literal text in <pre>", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({ content: "# TypeScript conventions" }),
    );

    renderPreview("conventions/typescript.md");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "TypeScript conventions" }),
      ).toBeTruthy();
    });
    expect(document.querySelector("pre")).toBeNull();
  });
});

// ── Content — non-`.md` stays verbatim in <pre> (I-E4) ──────────────────────

describe("LayerPreview — non-markdown content (.py)", () => {
  it("renders content inside a pre element, verbatim", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({
        rel_path: "scripts/x.py",
        name: "x.py",
        content: "# not a heading, a Python comment",
      }),
    );

    renderPreview("scripts/x.py");

    await waitFor(() => {
      const pre = document.querySelector("pre");
      expect(pre).not.toBeNull();
      expect(pre?.textContent).toContain("# not a heading, a Python comment");
    });
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

// ── Markdown security — I-E1/I-E2/I-E3, AC4/AC5 ─────────────────────────────

describe("LayerPreview — markdown security", () => {
  it("never mounts an <img> for an <img onerror> HTML payload; text stays visible", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({ content: '<img src=x onerror="alert(1)">' }),
    );

    renderPreview("notes/payload.md");

    await waitFor(() => {
      expect(screen.getByText(/<img/)).toBeTruthy();
    });
    expect(document.querySelector("img")).toBeNull();
  });

  it("empties the href of a `javascript:` link (default urlTransform)", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({ content: "[x](javascript:alert(1))" }),
    );

    renderPreview("notes/payload.md");

    await waitFor(() => {
      const link = screen.getByText("x").closest("a");
      expect(link?.getAttribute("href")).toBe("");
    });
  });

  it("never loads a remote markdown image; shows a text placeholder instead", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({ content: "![t](http://x/y.png)" }),
    );

    renderPreview("notes/payload.md");

    await waitFor(() => {
      expect(screen.getByText("[imagen: t — http://x/y.png]")).toBeTruthy();
    });
    expect(document.querySelector("img")).toBeNull();
  });
});

// ── Too large ─────────────────────────────────────────────────────────────────

describe("LayerPreview — too_large", () => {
  it("renders too-large state message", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({ too_large: true, content: null, size_bytes: 2_097_152 }),
    );

    renderPreview("big-file.bin");

    await waitFor(() => {
      expect(screen.getByText(/File too large to preview/i)).toBeTruthy();
    });
  });
});

// ── Binary ────────────────────────────────────────────────────────────────────

describe("LayerPreview — binary", () => {
  it("renders 'Binary file — cannot preview' message", async () => {
    mockFetchLayerFile.mockResolvedValue(
      makeFileResponse({ binary: true, content: null }),
    );

    renderPreview("image.png");

    await waitFor(() => {
      expect(screen.getByText(/Binary file — cannot preview/i)).toBeTruthy();
    });
  });
});

// ── Forbidden ─────────────────────────────────────────────────────────────────

describe("LayerPreview — forbidden (403)", () => {
  it("renders 'Access forbidden' message", async () => {
    mockFetchLayerFile.mockRejectedValue(
      Object.assign(new Error("Access forbidden for path: ../etc/passwd"), {
        name: "ForbiddenError",
      }),
    );

    renderPreview("../etc/passwd");

    await waitFor(() => {
      expect(screen.getByText(/Access forbidden/i)).toBeTruthy();
    });
  });
});

// ── Not found ─────────────────────────────────────────────────────────────────

describe("LayerPreview — not found (404)", () => {
  it("renders 'File not found' message", async () => {
    mockFetchLayerFile.mockRejectedValue(
      Object.assign(new Error("Layer file not found: missing.md"), {
        name: "LayerNotFoundError",
      }),
    );

    renderPreview("missing.md");

    await waitFor(() => {
      expect(screen.getByText(/File not found/i)).toBeTruthy();
    });
  });
});
