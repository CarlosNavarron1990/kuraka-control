/**
 * Unit tests for domain/overrides.ts (Story A / REQ-20260901-S7).
 *
 * Covers §4.1 firmas congeladas: `baselineRelPath` (AC4, 6 cases),
 * `compareOverride` (§1 D1 order, 7 cases incl. baseline-unreadable and
 * not_comparable), `parseSnapshot` (3 cases), `countLines` (3 cases). All
 * fixtures are synthetic — I-A6: no live vault figures in any assertion.
 */
import { describe, it, expect } from "vitest";
import {
  baselineRelPath,
  displayName,
  compareOverride,
  parseSnapshot,
  countLines,
  sortEntries,
} from "./overrides.js";
import type { OverrideEntry } from "@kuraka-control/contracts";

// ---------------------------------------------------------------------------
// baselineRelPath (AC4)
// ---------------------------------------------------------------------------

describe("baselineRelPath", () => {
  it("should map agents/<n>.md to itself", () => {
    expect(baselineRelPath("agents", "agents/backend-developer.md")).toBe(
      "agents/backend-developer.md",
    );
  });

  it("should map commands/<n>.md to itself", () => {
    expect(baselineRelPath("commands", "commands/lint.md")).toBe("commands/lint.md");
  });

  it("should map skills/<n>/SKILL.md to skills/<n>.md", () => {
    expect(baselineRelPath("skills", "skills/case-debug/SKILL.md")).toBe("skills/case-debug.md");
  });

  it("should map skills/<n>.md to itself", () => {
    expect(baselineRelPath("skills", "skills/kuraka.md")).toBe("skills/kuraka.md");
  });

  it("should return null for an agents file without a .md extension", () => {
    expect(baselineRelPath("agents", "agents/backend-developer.txt")).toBeNull();
  });

  it("should return null for a skills file nested deeper than <n>/SKILL.md", () => {
    expect(baselineRelPath("skills", "skills/x/nested/SKILL.md")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// displayName (AC4)
// ---------------------------------------------------------------------------

describe("displayName", () => {
  it("should return <n> for a mapped agents file", () => {
    expect(displayName("agents", "agents/backend-developer.md")).toBe("backend-developer");
  });

  it("should return <n> for a mapped skills/<n>/SKILL.md file", () => {
    expect(displayName("skills", "skills/case-debug/SKILL.md")).toBe("case-debug");
  });

  it("should return rel_path without the category prefix for an unmapped file", () => {
    expect(displayName("skills", "skills/x/nested/SKILL.md")).toBe("x/nested/SKILL.md");
  });
});

// ---------------------------------------------------------------------------
// compareOverride (§1 D1 — frozen evaluation order)
// ---------------------------------------------------------------------------

describe("compareOverride", () => {
  const base = {
    platform: "claude",
    overrideRead: "ok" as const,
    hash: "abc123def456",
    baselineRelPath: "agents/x.md",
    baselineExists: true,
    baselineRead: "ok" as const,
    baselineHash: "abc123def456",
  };

  it("should return unreadable when the override itself failed to read (step 1, wins over everything)", () => {
    expect(compareOverride({ ...base, overrideRead: "failed" })).toBe("unreadable");
  });

  it("should return no_baseline when baselineRelPath is null", () => {
    expect(compareOverride({ ...base, baselineRelPath: null, baselineExists: false })).toBe(
      "no_baseline",
    );
  });

  it("should return no_baseline when baselineRelPath maps but the file does not exist", () => {
    expect(compareOverride({ ...base, baselineExists: false })).toBe("no_baseline");
  });

  it("should return not_comparable for a non-claude platform (before reading the baseline)", () => {
    expect(
      compareOverride({ ...base, platform: "antigravity", baselineRead: "skipped", baselineHash: null }),
    ).toBe("not_comparable");
  });

  it("should return unreadable when the baseline exists but failed to read (D1.b)", () => {
    expect(compareOverride({ ...base, baselineRead: "failed", baselineHash: null })).toBe(
      "unreadable",
    );
  });

  it("should return identical when the hashes match", () => {
    expect(compareOverride(base)).toBe("identical");
  });

  it("should return divergent when the hashes differ", () => {
    expect(compareOverride({ ...base, baselineHash: "999999999999" })).toBe("divergent");
  });
});

// ---------------------------------------------------------------------------
// parseSnapshot
// ---------------------------------------------------------------------------

describe("parseSnapshot", () => {
  it("should extract the date from a MANIFEST body verbatim", () => {
    const manifest = [
      "# Overrides — project-specific tunings snapshotted from .claude/",
      "",
      "project: bol-cert-no-deudor",
      "snapshot: 2026-09-01",
      "",
      "Re-applied on top of the vault copy after every mount (project wins).",
    ].join("\n");
    expect(parseSnapshot(manifest)).toBe("2026-09-01");
  });

  it("should return null when there is no snapshot line", () => {
    expect(parseSnapshot("project: foo\n\nNo snapshot line here.\n")).toBeNull();
  });

  it("should return null for a null manifest and for a YAML-like line with extra spaces", () => {
    expect(parseSnapshot(null)).toBeNull();
    expect(parseSnapshot("snapshot:   2026-09-01  extra\n")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// countLines
// ---------------------------------------------------------------------------

describe("countLines", () => {
  it("should return 0 for an empty string", () => {
    expect(countLines("")).toBe(0);
  });

  it("should count a final unterminated line", () => {
    expect(countLines("line one\nline two")).toBe(2);
  });

  it("should not add an extra line when the text ends in a newline", () => {
    expect(countLines("line one\nline two\n")).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// sortEntries
// ---------------------------------------------------------------------------

describe("sortEntries", () => {
  it("should order agents before skills before commands, then by rel_path", () => {
    // Arrange
    const make = (category: OverrideEntry["category"], rel_path: string): OverrideEntry => ({
      category,
      rel_path,
      name: rel_path,
      hash: null,
      size_bytes: null,
      lines: null,
      baseline_rel_path: null,
      baseline_exists: false,
      baseline_lines: null,
      comparison: "no_baseline",
    });
    const entries = [
      make("commands", "commands/lint.md"),
      make("skills", "skills/b.md"),
      make("agents", "agents/z.md"),
      make("skills", "skills/a.md"),
      make("agents", "agents/a.md"),
    ];

    // Act
    const sorted = sortEntries(entries);

    // Assert
    expect(sorted.map((e) => e.rel_path)).toEqual([
      "agents/a.md",
      "agents/z.md",
      "skills/a.md",
      "skills/b.md",
      "commands/lint.md",
    ]);
  });
});
