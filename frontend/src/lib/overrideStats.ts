/**
 * overrideStats — pure helpers for the Agentes tab (Story A / REQ-20260901-S7)
 * and the registry-path header badge context (Story C).
 *
 * No fs/network. `daysSince` parses a verbatim `YYYY-MM-DD` snapshot date as
 * UTC 00:00 SOLELY to compute a relative day count — the date itself is
 * always rendered verbatim elsewhere (I-U1, `typescript.md` §fechas: never
 * `new Date()` to DISPLAY an external date string).
 */
import type { OverrideCategory, OverrideEntry } from "@kuraka-control/contracts";

const MS_PER_DAY = 86_400_000;

/** SCHEMA-FROZEN §1 D4 — "two weeks without a mount" is the stale threshold. */
export const STALE_SNAPSHOT_DAYS = 14;

/**
 * Days between a verbatim `YYYY-MM-DD` snapshot date (parsed as UTC 00:00)
 * and `now`. A negative result (clock skew) floors to 0 — never a warning.
 */
export function daysSince(dateStr: string, now: Date = new Date()): number {
  const parsed = Date.parse(`${dateStr}T00:00:00Z`);
  const diff = Math.floor((now.getTime() - parsed) / MS_PER_DAY);
  return diff < 0 ? 0 : diff;
}

/** `null` (no snapshot date) is never stale — there is nothing to compare. */
export function isStaleSnapshot(dateStr: string | null, now: Date = new Date()): boolean {
  if (dateStr === null) return false;
  return daysSince(dateStr, now) > STALE_SNAPSHOT_DAYS;
}

const CATEGORY_ORDER: OverrideCategory[] = ["agents", "skills", "commands"];

export interface CategoryGroup {
  category: OverrideCategory;
  entries: OverrideEntry[];
}

/**
 * Groups a platform's flat, already-sorted `entries` (category asc, then
 * rel_path asc — `domain/overrides.ts::sortEntries`) into per-category
 * buckets for `<details>` rendering. A category with zero entries is
 * omitted (SCHEMA-FROZEN §1 AC11) rather than rendered empty.
 */
export function groupByCategory(entries: OverrideEntry[]): CategoryGroup[] {
  const groups: CategoryGroup[] = [];
  for (const category of CATEGORY_ORDER) {
    const inCategory = entries.filter((e) => e.category === category);
    if (inCategory.length > 0) groups.push({ category, entries: inCategory });
  }
  return groups;
}

/**
 * `Δ +N / −N líneas` — only when BOTH `lines` and `baseline_lines` are known
 * (SCHEMA-FROZEN §6 "Δ líneas"row); `null` otherwise (e.g. `no_baseline`,
 * `not_comparable`, `unreadable`).
 */
export function formatLinesDelta(lines: number | null, baselineLines: number | null): string | null {
  if (lines === null || baselineLines === null) return null;
  const delta = lines - baselineLines;
  const sign = delta >= 0 ? "+" : "";
  return `Δ ${sign}${delta} líneas`;
}
