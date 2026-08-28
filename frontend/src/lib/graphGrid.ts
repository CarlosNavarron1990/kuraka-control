/**
 * gridColumnsForWidth — column-major grid split for `graphLayout.ts`'s
 * skills/commands regions (defect B of the Phase 6.8 smoke fix: a 28-item
 * single column was ~2400px tall and dominated the whole layout's height).
 * Split into its own file to keep `graphLayout.ts` under
 * `conventions.max_frontend_file_loc`.
 */

/**
 * Splits `keys` into a grid instead of one column. Column count is DERIVED
 * from `targetWidth`, never hardcoded: as many `laneWidth`-wide lanes
 * (separated by `laneGapX`) as fit, so the region reuses width the layout
 * already claims instead of adding height nothing needs. Falls back to one
 * column when `targetWidth` can't fit a second lane. Keys are sorted
 * alphabetically, then distributed column-first (column 0 fills
 * top-to-bottom before column 1 starts) — same reading order as a plain
 * single column.
 */
export function gridColumnsForWidth(
  keys: string[],
  targetWidth: number,
  laneWidth: number,
  laneGapX: number,
): string[][] {
  if (keys.length === 0) return [];
  const sorted = [...keys].sort((a, b) => a.localeCompare(b));

  let columnCount = 1;
  for (let candidate = 2; candidate <= sorted.length; candidate++) {
    const width = candidate * laneWidth + (candidate - 1) * laneGapX;
    if (width > targetWidth) break;
    columnCount = candidate;
  }

  const rows = Math.ceil(sorted.length / columnCount);
  // Re-derive columnCount from `rows`: the candidate loop above picks the
  // widest column count that FITS, but `rows = ceil(n / columnCount)` can
  // then leave trailing columns empty (e.g. n=14, columnCount=8 → rows=2,
  // but 2 rows only need ceil(14/2)=7 columns) — an empty last column made
  // `regionWidth` (graphLayout.ts) one lane wider than its actual content.
  columnCount = Math.ceil(sorted.length / rows);
  const columns: string[][] = Array.from({ length: columnCount }, () => []);
  sorted.forEach((key, index) => {
    const columnIndex = Math.min(Math.floor(index / rows), columnCount - 1);
    columns[columnIndex]!.push(key);
  });
  return columns;
}
