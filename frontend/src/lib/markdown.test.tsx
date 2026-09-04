import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import { MarkdownBody, MD_RENDER_MAX_BYTES } from "./markdown.js";

/**
 * markdown.tsx unit tests (REQ-20260903-S7b Story F). Covers the shared
 * config consumed by every `.md-body` render site — the four consumer
 * integration tests (LayerPreview, RetroTabContent, TriageDetailPage,
 * PromptViewer) only need to prove THEY pipe their field into
 * `MarkdownBody`; the security/structure guarantees are proven once, here.
 */

afterEach(() => {
  cleanup();
});

describe("MarkdownBody — structure", () => {
  it("renders a `#` heading as an h1 inside a .md-body scope", () => {
    render(<MarkdownBody>{"# Title\n\nBody paragraph."}</MarkdownBody>);

    expect(screen.getByRole("heading", { level: 1, name: "Title" })).toBeTruthy();
    expect(screen.getByText("Body paragraph.")).toBeTruthy();
    expect(document.querySelector(".md-body")).not.toBeNull();
  });

  it("renders a GFM table", () => {
    const content = "| A | B |\n| --- | --- |\n| 1 | 2 |\n";
    render(<MarkdownBody>{content}</MarkdownBody>);

    expect(screen.getByRole("table")).toBeTruthy();
    expect(within(screen.getByRole("table")).getByText("A")).toBeTruthy();
  });

  it("merges a caller className with the base md-body class", () => {
    render(<MarkdownBody className="p-4">{"text"}</MarkdownBody>);

    const el = document.querySelector(".md-body");
    expect(el?.className).toBe("md-body p-4");
  });
});

describe("MarkdownBody — security (no raw HTML path)", () => {
  it("never mounts an <img> for an <img onerror> HTML payload; text stays visible", () => {
    render(<MarkdownBody>{'<img src=x onerror="alert(1)">'}</MarkdownBody>);

    expect(screen.getByText(/<img/)).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });

  it("empties the href of a `javascript:` link (default urlTransform)", () => {
    render(<MarkdownBody>{"[x](javascript:alert(1))"}</MarkdownBody>);

    const link = screen.getByText("x").closest("a");
    expect(link?.getAttribute("href")).toBe("");
  });

  it("never loads a remote markdown image; shows a text placeholder instead", () => {
    render(<MarkdownBody>{"![t](http://x/y.png)"}</MarkdownBody>);

    expect(screen.getByText("[imagen: t — http://x/y.png]")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });

  it("opens an external (http/https) link in a new tab with a hardened rel", () => {
    render(<MarkdownBody>{"[docs](https://example.com)"}</MarkdownBody>);

    const link = screen.getByText("docs").closest("a");
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("does NOT open an internal anchor link in a new tab (F9)", () => {
    render(<MarkdownBody>{"[section](#seccion)"}</MarkdownBody>);

    const link = screen.getByText("section").closest("a");
    expect(link?.getAttribute("target")).toBeNull();
    expect(link?.getAttribute("rel")).toBeNull();
  });

  it("does NOT open an internal relative-path link in a new tab (F9)", () => {
    render(<MarkdownBody>{"[projects](/projects/foo)"}</MarkdownBody>);

    const link = screen.getByText("projects").closest("a");
    expect(link?.getAttribute("target")).toBeNull();
  });
});

describe("MarkdownBody — render cap (F1, superlinear GFM-table guard)", () => {
  it("renders normally just below MD_RENDER_MAX_BYTES (63 KiB)", () => {
    const body = "x".repeat(63 * 1024 - 20);
    render(<MarkdownBody>{`# Title\n\n${body}`}</MarkdownBody>);

    expect(screen.getByRole("heading", { level: 1, name: "Title" })).toBeTruthy();
    expect(document.querySelector("pre")).toBeNull();
  });

  it("falls back to a raw <pre> above MD_RENDER_MAX_BYTES (65 KiB), with a bilingual notice", () => {
    const body = "x".repeat(65 * 1024);
    render(<MarkdownBody>{`# Title\n\n${body}`}</MarkdownBody>);

    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    const pre = document.querySelector("pre");
    expect(pre).not.toBeNull();
    expect(pre?.textContent?.length).toBeGreaterThan(MD_RENDER_MAX_BYTES);
    expect(screen.getByText(/demasiado grande para renderizar/)).toBeTruthy();
    expect(screen.getByText(/File too large to render/)).toBeTruthy();
  });
});
