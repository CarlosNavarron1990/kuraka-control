/**
 * Unit tests for the MAX_DIFF_OUTPUT_LINES cap (Story D / REQ-20260903-S7b,
 * SCHEMA-FROZEN-REQ-20260903-S7b.md §3.2 AC1): "output sobre cota → hunks
 * enteros hasta la cota + truncated" — a hunk is dropped WHOLE, never split
 * mid-way.
 *
 * `diff`'s structuredPatch is fully mocked here (separate file from
 * overrideDiff.test.ts, which needs the REAL implementation) to return
 * hand-sized hunks — this decouples the truncation logic under test from
 * jsdiff's actual hunk-boundary algorithm, which we do not control.
 * `diffTexts`'s own countLines-based input-cap check runs on the real
 * baseline/override text, so those stay short (well under
 * MAX_DIFF_INPUT_LINES) — only the mocked patch.hunks size is large.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("diff", () => ({ structuredPatch: vi.fn() }));

import { structuredPatch } from "diff";
import { diffTexts, MAX_DIFF_OUTPUT_LINES } from "./overrideDiff.js";

const mockStructuredPatch = vi.mocked(structuredPatch);

/** Builds a fake jsdiff hunk with `n` add-lines (each "+lineK"). */
function _fakeHunk(n: number, startOffset: number): { oldStart: number; oldLines: number; newStart: number; newLines: number; lines: string[] } {
  return {
    oldStart: startOffset,
    oldLines: 0,
    newStart: startOffset,
    newLines: n,
    lines: Array.from({ length: n }, (_, i) => `+line${startOffset}-${i}`),
  };
}

describe("diffTexts — output cap: whole hunks dropped, never split mid-hunk", () => {
  it("should drop the whole third hunk (not split it) once accumulated output would exceed the cap", () => {
    // Arrange — 800 + 800 = 1600 (<= 2000); adding the third 800-line hunk
    // would make 2400 (> 2000), so the third hunk must be dropped WHOLE.
    mockStructuredPatch.mockReturnValue({
      hunks: [_fakeHunk(800, 1), _fakeHunk(800, 900), _fakeHunk(800, 1800)],
    } as ReturnType<typeof structuredPatch>);

    // Act
    const result = diffTexts("short baseline", "short override");

    // Assert
    expect(result.hunks).toHaveLength(2);
    expect(result.truncated).toBe(true);
    // The dropped hunk's start offset (1800) must not appear anywhere in the
    // accepted output — proving it was excluded whole, not sliced.
    const allLineTexts = result.hunks.flatMap((h) => h.lines.map((l) => l.text));
    expect(allLineTexts.some((t) => t.startsWith("line1800-"))).toBe(false);
  });

  it("should NOT truncate when accumulated output lands exactly at the cap (boundary, not over)", () => {
    // Arrange — 1000 + 1000 = 2000, exactly MAX_DIFF_OUTPUT_LINES.
    mockStructuredPatch.mockReturnValue({
      hunks: [_fakeHunk(1000, 1), _fakeHunk(1000, 1500)],
    } as ReturnType<typeof structuredPatch>);
    expect(2000).toBe(MAX_DIFF_OUTPUT_LINES);

    // Act
    const result = diffTexts("short baseline", "short override");

    // Assert — boundary is ">" not ">=", so exactly-at-cap is NOT truncated.
    expect(result.hunks).toHaveLength(2);
    expect(result.truncated).toBe(false);
  });

  it("should truncate as soon as one more line would exceed the cap by even 1 line", () => {
    // Arrange — first hunk exactly 2000, second hunk of 1 line pushes to 2001.
    mockStructuredPatch.mockReturnValue({
      hunks: [_fakeHunk(2000, 1), _fakeHunk(1, 3000)],
    } as ReturnType<typeof structuredPatch>);

    // Act
    const result = diffTexts("short baseline", "short override");

    // Assert
    expect(result.hunks).toHaveLength(1);
    expect(result.truncated).toBe(true);
  });
});
