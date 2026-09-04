/**
 * Unit tests for the pure hunk-diff domain (Story D / REQ-20260903-S7b,
 * SCHEMA-FROZEN-REQ-20260903-S7b.md §3.2).
 *
 * `structuredPatch` from `diff` is wrapped in a spy (real implementation
 * preserved via `importOriginal`) so the input-cap test can assert it is
 * NEVER called — the positive control for that spy is the happy-path test
 * below, which asserts it IS called exactly once (rules/17 T9 / rule 19
 * R-CONTROL: a "never called" claim needs a sibling that proves the spy
 * can register a call at all).
 *
 * The output-cap (MAX_DIFF_OUTPUT_LINES, whole-hunk truncation) is covered
 * separately in overrideDiff.output-cap.test.ts, where `structuredPatch` is
 * fully mocked to return hand-sized hunks — deterministic regardless of the
 * real jsdiff algorithm's hunk boundaries.
 *
 * No live store figures anywhere (I-A6 / rules/17 T9.1) — every fixture
 * below is synthetic, constructed in-test.
 */
import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("diff", async (importOriginal) => {
  const actual = await importOriginal<typeof import("diff")>();
  return { ...actual, structuredPatch: vi.fn(actual.structuredPatch) };
});

import { structuredPatch } from "diff";
import { diffTexts, DIFF_CONTEXT_LINES, MAX_DIFF_INPUT_LINES, MAX_DIFF_OUTPUT_LINES } from "./overrideDiff.js";

const mockStructuredPatch = vi.mocked(structuredPatch);

afterEach(() => {
  vi.clearAllMocks();
});

// ── Constants (documented cotas, not asserted magic numbers elsewhere) ──────

describe("overrideDiff — frozen constants", () => {
  it("should expose the frozen caps from SCHEMA-FROZEN §3.2 / CAL-D", () => {
    expect(DIFF_CONTEXT_LINES).toBe(3);
    expect(MAX_DIFF_INPUT_LINES).toBe(4000);
    expect(MAX_DIFF_OUTPUT_LINES).toBe(2000);
  });
});

// ── Happy path: kind mapping + text without prefix ───────────────────────────

describe("diffTexts — happy path: add/del/context kind mapping", () => {
  it("should map +/-/space-prefixed lines to add/del/context with the prefix stripped from text", () => {
    // Arrange
    const baseline = "a\nb\nc\n";
    const override = "a\nX\nc\n";

    // Act
    const result = diffTexts(baseline, override);

    // Assert
    expect(result.truncated).toBe(false);
    expect(result.hunks).toHaveLength(1);
    const lines = result.hunks[0]?.lines ?? [];
    const del = lines.find((l) => l.kind === "del");
    const add = lines.find((l) => l.kind === "add");
    const context = lines.filter((l) => l.kind === "context");

    expect(del?.text).toBe("b");
    expect(add?.text).toBe("X");
    expect(context.map((l) => l.text)).toEqual(expect.arrayContaining(["a", "c"]));
    // No line's text keeps a leading +/-/space diff-prefix character.
    for (const line of lines) {
      expect(line.text.startsWith("+")).toBe(false);
      expect(line.text.startsWith("-")).toBe(false);
    }
  });

  it("[calibration] should call structuredPatch exactly once for a diffable pair under the input cap", () => {
    // Arrange — positive control for the "never called" assertion below.
    const baseline = "a\nb\n";
    const override = "a\nc\n";

    // Act
    diffTexts(baseline, override);

    // Assert
    expect(mockStructuredPatch).toHaveBeenCalledTimes(1);
  });

  it("should echo old_start/old_lines/new_start/new_lines from the underlying patch hunk", () => {
    // Arrange
    const baseline = "a\nb\nc\n";
    const override = "a\nX\nc\n";

    // Act
    const result = diffTexts(baseline, override);

    // Assert
    const hunk = result.hunks[0];
    expect(hunk?.old_start).toBe(1);
    expect(hunk?.old_lines).toBe(3);
    expect(hunk?.new_start).toBe(1);
    expect(hunk?.new_lines).toBe(3);
  });
});

// ── "\ No newline at end of file" marker is filtered out (F3, not a real line) ──

describe('diffTexts — jsdiff "No newline at end of file" marker is dropped, not mapped to context', () => {
  it("should exclude the literal jsdiff marker line — it exists in neither input file (deviation from freeze §3.2 slice(1)-always)", () => {
    // Arrange — verified live against diff@9.0.0: structuredPatch("baseline",
    // "override", "line1\nline2", "line1\nline2\nline3\n", ...) emits the
    // literal line "\\ No newline at end of file" (backslash + space) among
    // `hunk.lines`. It must not survive into the mapped result at all.
    const baseline = "line1\nline2";
    const override = "line1\nline2\nline3\n";

    // Act
    const result = diffTexts(baseline, override);

    // Assert
    const lines = result.hunks[0]?.lines ?? [];
    const marker = lines.find((l) => l.text.includes("No newline at end of file"));
    expect(marker).toBeUndefined();
  });
});

// ── Identical texts → no hunks, not truncated ────────────────────────────────

describe("diffTexts — identical baseline and override", () => {
  it("should return an empty hunks array and truncated:false when the two texts are identical", () => {
    // Arrange
    const text = "same\ncontent\nhere\n";

    // Act
    const result = diffTexts(text, text);

    // Assert
    expect(result.hunks).toEqual([]);
    expect(result.truncated).toBe(false);
  });
});

// ── Input cap (MAX_DIFF_INPUT_LINES) — structuredPatch NEVER called ─────────

describe("diffTexts — input cap: combined lines over MAX_DIFF_INPUT_LINES", () => {
  it("should return hunks:[] and truncated:true WITHOUT calling structuredPatch when combined input exceeds the cap", () => {
    // Arrange — 2001 + 2001 = 4002 lines > MAX_DIFF_INPUT_LINES (4000).
    const baseline = Array.from({ length: 2001 }, (_, i) => `baseline-${i}`).join("\n");
    const override = Array.from({ length: 2001 }, (_, i) => `override-${i}`).join("\n");

    // Act
    const result = diffTexts(baseline, override);

    // Assert
    expect(result.hunks).toEqual([]);
    expect(result.truncated).toBe(true);
    expect(mockStructuredPatch).not.toHaveBeenCalled();
  });

  it("should still call structuredPatch when combined input is exactly at the cap (boundary, not over)", () => {
    // Arrange — 2000 + 2000 = 4000, NOT over MAX_DIFF_INPUT_LINES.
    const baseline = Array.from({ length: 2000 }, (_, i) => `b${i}`).join("\n");
    const override = Array.from({ length: 2000 }, (_, i) => `o${i}`).join("\n");

    // Act
    diffTexts(baseline, override);

    // Assert — boundary is ">" not ">=", so exactly-at-cap still diffs.
    expect(mockStructuredPatch).toHaveBeenCalledTimes(1);
  });
});
