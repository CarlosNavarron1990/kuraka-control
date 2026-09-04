/**
 * Unit tests for domain/appends.ts (Story A / REQ-20260903-S7b).
 *
 * Covers §3.1 firmas congeladas: `isAppendFile`/`agentFromFile` (name
 * shapes), `extractHeadings` (order + cap), `extractRefs` (AC5, 6 cases:
 * two forms of the same cycle, a lesson ref, a ref inside a fenced code
 * block, a repeated ref on the same line, no refs, ENMIENDA-A1 kind =
 * first appearance), `resolveRef` (AC6, the four-state table) and
 * `sortAppends`. All fixtures are synthetic (I-A6): no live vault figures.
 */
import { describe, it, expect } from "vitest";
import {
  agentFromFile,
  extractHeadings,
  extractRefs,
  isAppendFile,
  resolveRef,
  sortAppends,
  MAX_HEADINGS,
  MAX_HEADING_LENGTH,
} from "./appends.js";
import type { AgentAppend } from "@kuraka-control/contracts";

// ---------------------------------------------------------------------------
// isAppendFile / agentFromFile
// ---------------------------------------------------------------------------

describe("isAppendFile", () => {
  it("should accept a well-formed append file name", () => {
    expect(isAppendFile("final-auditor.append.md")).toBe(true);
  });

  it("should reject README.md", () => {
    expect(isAppendFile("README.md")).toBe(false);
  });

  it("should reject a plain agent file (no .append)", () => {
    expect(isAppendFile("final-auditor.md")).toBe(false);
  });

  it("should reject a name with a path separator", () => {
    expect(isAppendFile("sub/final-auditor.append.md")).toBe(false);
  });
});

describe("agentFromFile", () => {
  it("should strip the .append.md suffix", () => {
    expect(agentFromFile("backend-developer.append.md")).toBe("backend-developer");
  });
});

// ---------------------------------------------------------------------------
// extractHeadings
// ---------------------------------------------------------------------------

describe("extractHeadings", () => {
  it("should collect '## ' lines in order, trimmed", () => {
    const text = "intro\n## First heading \nbody\n## Second heading\n### not-h2\n";
    expect(extractHeadings(text)).toEqual(["First heading", "Second heading"]);
  });

  it("should return [] when there are no H2 lines", () => {
    expect(extractHeadings("just some prose\nno headings here\n")).toEqual([]);
  });

  it("should cap at MAX_HEADINGS", () => {
    const lines = Array.from({ length: MAX_HEADINGS + 5 }, (_, i) => `## h${i}`).join("\n");
    expect(extractHeadings(lines)).toHaveLength(MAX_HEADINGS);
  });

  it("should match a heading on a CRLF line (F6)", () => {
    expect(extractHeadings("## A\r\n")).toEqual(["A"]);
  });

  it("should cap a single heading's length at MAX_HEADING_LENGTH (F3, amplification guard)", () => {
    const long = "a".repeat(MAX_HEADING_LENGTH + 100);
    const [heading] = extractHeadings(`## ${long}\n`);
    expect(heading).toHaveLength(MAX_HEADING_LENGTH);
  });

  it("should leave a heading under MAX_HEADING_LENGTH untouched", () => {
    const short = "a".repeat(MAX_HEADING_LENGTH - 10);
    const [heading] = extractHeadings(`## ${short}\n`);
    expect(heading).toHaveLength(MAX_HEADING_LENGTH - 10);
  });
});

// ---------------------------------------------------------------------------
// extractRefs (AC5 — 6 cases)
// ---------------------------------------------------------------------------

describe("extractRefs", () => {
  it("should dedupe the RETRO- and bare forms of the same cycle into one ref", () => {
    const text = "line1\ncites RETRO-REQ-20260812-slug here\nlater REQ-20260812-slug again\n";
    const refs = extractRefs(text);
    expect(refs).toHaveLength(1);
    expect(refs[0]).toMatchObject({ ref: "REQ-20260812-slug", occurrences: 2, first_line: 2 });
  });

  it("should tag a first appearance of RETRO- as kind retro (ENMIENDA-A1)", () => {
    const text = "RETRO-REQ-20260812-slug then REQ-20260812-slug\n";
    const [ref] = extractRefs(text);
    expect(ref?.kind).toBe("retro");
  });

  it("should tag an LL-### reference as kind lesson", () => {
    const [ref] = extractRefs("see LL-009 for context\n");
    expect(ref).toMatchObject({ ref: "LL-009", kind: "lesson", occurrences: 1 });
  });

  it("should count a ref inside a fenced code block as a textual fact", () => {
    const text = "prose\n```\nREQ-20260701-example\n```\nmore prose\n";
    const [ref] = extractRefs(text);
    expect(ref).toMatchObject({ ref: "REQ-20260701-example", first_line: 3, occurrences: 1 });
  });

  it("should count a ref repeated on the same line twice", () => {
    const text = "duplicate REQ-20260702-x and REQ-20260702-x again\n";
    const [ref] = extractRefs(text);
    expect(ref).toMatchObject({ ref: "REQ-20260702-x", first_line: 1, occurrences: 2 });
  });

  it("should return [] when the text has no refs", () => {
    expect(extractRefs("no citations in this file at all\n")).toEqual([]);
  });

  it("should cap the reference suffix length at 64 chars (F3, amplification guard)", () => {
    const long = "a".repeat(300);
    const [ref] = extractRefs(`REQ-20260812-${long}\n`);
    // "REQ-" (4) + 8 digits + up to 64 more chars (the "-" separator counts
    // toward that 64, per the frozen suffix pattern `[\w-]{0,64}`).
    expect(ref?.ref).toHaveLength(4 + 8 + 64);
    expect(ref?.ref.length).toBeLessThan(long.length);
  });

  it("should leave a short reference suffix untouched", () => {
    const [ref] = extractRefs("REQ-20260812-slug\n");
    expect(ref?.ref).toBe("REQ-20260812-slug");
  });
});

// ---------------------------------------------------------------------------
// resolveRef (AC6 — four states)
// ---------------------------------------------------------------------------

describe("resolveRef", () => {
  it("should resolve a lesson to not_applicable regardless of cycleDirs", () => {
    expect(resolveRef("LL-009", "lesson", ["REQ-20990101"])).toEqual({
      resolution: "not_applicable",
      cycle: null,
    });
  });

  it("should resolve to 'resolved' on an exact dirname match", () => {
    expect(resolveRef("REQ-20990101", "req", ["REQ-20990101"])).toEqual({
      resolution: "resolved",
      cycle: "REQ-20990101",
    });
  });

  it("should resolve to 'resolved' on a prefix + '-' dirname match", () => {
    expect(resolveRef("REQ-20990101", "req", ["REQ-20990101-slug"])).toEqual({
      resolution: "resolved",
      cycle: "REQ-20990101-slug",
    });
  });

  it("should resolve to 'ambiguous' when more than one dirname matches", () => {
    const dirs = ["REQ-20990101-alpha", "REQ-20990101-beta"];
    expect(resolveRef("REQ-20990101", "req", dirs)).toEqual({ resolution: "ambiguous", cycle: null });
  });

  it("should resolve to 'unresolved' when no dirname matches", () => {
    expect(resolveRef("REQ-20990101", "req", ["REQ-20990202"])).toEqual({
      resolution: "unresolved",
      cycle: null,
    });
  });

  it("should not false-positive on a bare prefix without the '-' separator", () => {
    // "REQ-209901010" starts with "REQ-20990101" as a raw substring, but the
    // resolver requires an exact match OR a "-"-delimited prefix — a longer
    // dirname glued directly onto the ref must NOT count as a hit.
    expect(resolveRef("REQ-20990101", "req", ["REQ-209901010"])).toEqual({
      resolution: "unresolved",
      cycle: null,
    });
  });
});

// ---------------------------------------------------------------------------
// sortAppends
// ---------------------------------------------------------------------------

describe("sortAppends", () => {
  it("should sort entries by agent ascending and return a new array", () => {
    const make = (agent: string): AgentAppend => ({
      agent,
      rel_path: `agents/${agent}.append.md`,
      size_bytes: 1,
      lines: 1,
      headings: [],
      refs: [],
      framework_agent_exists: true,
      readable: true,
    });
    const input = [make("zeta"), make("alpha"), make("mid")];
    const sorted = sortAppends(input);
    expect(sorted.map((e) => e.agent)).toEqual(["alpha", "mid", "zeta"]);
    expect(sorted).not.toBe(input);
  });
});
