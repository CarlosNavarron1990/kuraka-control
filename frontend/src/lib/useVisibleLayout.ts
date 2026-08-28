/**
 * useVisibleLayout — derives the toggle-filtered region blocks + their
 * member positions for `GraphCanvas` (Phase 5 FIX 2 + FIX 3 of the
 * REQ-20260823-S9-ayllu-map fix-run).
 *
 * Extracted for two reasons:
 *   1. LOC: keeps `GraphCanvas()` under `max_function_loc` (regression —
 *      the previous cycle's `useCanvasView` extraction existed for the
 *      same reason and this cycle's block/position derivation pushed the
 *      function back over the cap).
 *   2. Render churn: `computeRegionBlocks(map)` and `filterPositions(...)`
 *      previously recomputed on every render, handing `useFitScaleEffect`
 *      a NEW `visiblePositions` object each time — which re-triggers its
 *      `ResizeObserver` disconnect/reconnect on every pointermove of a
 *      drag. `useMemo` here makes both stable across renders that don't
 *      change `map`/`positions`/the toggles.
 *
 * Only the regions actually rendered (toggles applied) feed the fit-scale
 * bounding box (defect A, prior cycle) — a hidden region (skills, off by
 * default) must not inflate how far the visible graph zooms out.
 */
import { useMemo } from "react";
import type { AylluMap } from "@kuraka-control/contracts";
import { computeRegionBlocks, filterPositions, type LayoutPositions, type RegionBlock } from "./graphLayout.js";

interface VisibleLayout {
  blocks: RegionBlock[];
  visiblePositions: LayoutPositions;
}

export function useVisibleLayout(
  map: AylluMap,
  positions: LayoutPositions,
  showSkills: boolean,
  showCommands: boolean,
): VisibleLayout {
  const blocks = useMemo(
    () =>
      computeRegionBlocks(map).filter(
        (block) => (block.id !== "skills" || showSkills) && (block.id !== "commands" || showCommands),
      ),
    [map, showSkills, showCommands],
  );

  const visiblePositions = useMemo(
    () => filterPositions(positions, blocks.flatMap((block) => block.memberKeys)),
    [blocks, positions],
  );

  return { blocks, visiblePositions };
}
