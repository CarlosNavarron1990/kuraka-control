import { describe, expect, it } from "vitest";
import { gridColumnsForWidth } from "./graphGrid.js";

describe("gridColumnsForWidth (Phase 5 fix-run FIX 4 — no trailing empty column)", () => {
  it("never returns an empty column when rows halve the width-fitted column count", () => {
    // 14 keys at a width that fits exactly 8 lanes (laneWidth=240, laneGapX=48):
    // the fitted columnCount is 8, but rows=ceil(14/8)=2 only needs
    // ceil(14/2)=7 columns — the un-re-derived columnCount left an 8th,
    // empty column (and widened the region backdrop past its own content).
    const laneWidth = 240;
    const laneGapX = 48;
    const keys14 = Array.from({ length: 14 }, (_, index) => `command:cmd-${String(index).padStart(2, "0")}`);
    const w8lanes = 8 * laneWidth + 7 * laneGapX;

    expect(gridColumnsForWidth(keys14, w8lanes, laneWidth, laneGapX).every((column) => column.length > 0)).toBe(
      true,
    );
  });
});
