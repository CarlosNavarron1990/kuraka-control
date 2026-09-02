import { describe, it, expect } from "vitest";
import type { OverrideEntry } from "@kuraka-control/contracts";
import {
  daysSince,
  isStaleSnapshot,
  groupByCategory,
  formatLinesDelta,
  STALE_SNAPSHOT_DAYS,
} from "./overrideStats.js";

/**
 * overrideStats unit tests (Story A / REQ-20260901-S7, tab Agentes).
 * All fixtures are synthetic — no test fixes a vault-real count/date/name
 * (rules/17 T9.1 / SCHEMA-FROZEN I-A6).
 */

function makeEntry(overrides: Partial<OverrideEntry> = {}): OverrideEntry {
  return {
    category: "agents",
    rel_path: "agents/fixture.md",
    name: "fixture",
    hash: "abc123abc123",
    size_bytes: 100,
    lines: 20,
    baseline_rel_path: "agents/fixture.md",
    baseline_exists: true,
    baseline_lines: 18,
    comparison: "divergent",
    ...overrides,
  };
}

describe("daysSince — fixed clock", () => {
  it("returns 0 for the same day", () => {
    expect(daysSince("2026-09-02", new Date("2026-09-02T00:00:00Z"))).toBe(0);
  });

  it("returns 14 for a date exactly 14 days before now", () => {
    expect(daysSince("2026-08-19", new Date("2026-09-02T00:00:00Z"))).toBe(14);
  });

  it("floors a negative diff (clock skew) to 0", () => {
    expect(daysSince("2026-09-10", new Date("2026-09-02T00:00:00Z"))).toBe(0);
  });
});

describe("isStaleSnapshot — 14/15-day boundary", () => {
  it("is NOT stale at exactly 14 days", () => {
    expect(isStaleSnapshot("2026-08-19", new Date("2026-09-02T00:00:00Z"))).toBe(false);
  });

  it("IS stale at 15 days", () => {
    expect(isStaleSnapshot("2026-08-18", new Date("2026-09-02T00:00:00Z"))).toBe(true);
  });

  it("is never stale when the date is null", () => {
    expect(isStaleSnapshot(null, new Date("2026-09-02T00:00:00Z"))).toBe(false);
  });

  it("exports STALE_SNAPSHOT_DAYS as 14", () => {
    expect(STALE_SNAPSHOT_DAYS).toBe(14);
  });
});

describe("groupByCategory — grouping and order", () => {
  it("groups entries under their category, in agents -> skills -> commands order", () => {
    const entries = [
      makeEntry({ category: "commands", rel_path: "commands/x.md", name: "x" }),
      makeEntry({ category: "agents", rel_path: "agents/a.md", name: "a" }),
      makeEntry({ category: "skills", rel_path: "skills/s.md", name: "s" }),
    ];

    const groups = groupByCategory(entries);

    expect(groups.map((g) => g.category)).toEqual(["agents", "skills", "commands"]);
    expect(groups[0]?.entries).toHaveLength(1);
  });

  it("omits a category with zero entries rather than rendering it empty", () => {
    const entries = [makeEntry({ category: "skills", rel_path: "skills/s.md", name: "s" })];

    const groups = groupByCategory(entries);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.category).toBe("skills");
  });

  it("returns [] for an empty entries array", () => {
    expect(groupByCategory([])).toEqual([]);
  });
});

describe("formatLinesDelta", () => {
  it("formats a positive delta with a leading +", () => {
    expect(formatLinesDelta(25, 20)).toBe("Δ +5 líneas");
  });

  it("formats a negative delta with its own - sign, no extra +", () => {
    expect(formatLinesDelta(15, 20)).toBe("Δ -5 líneas");
  });

  it("returns null when lines is null", () => {
    expect(formatLinesDelta(null, 20)).toBeNull();
  });

  it("returns null when baseline_lines is null", () => {
    expect(formatLinesDelta(20, null)).toBeNull();
  });
});
