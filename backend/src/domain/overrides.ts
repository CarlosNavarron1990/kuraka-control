/**
 * Domain layer — pure override→baseline mapping and comparison (Story A /
 * REQ-20260901-S7, SCHEMA-FROZEN-REQ-20260901-S7.md §1 D1 + §4.1).
 *
 * No fs, no process.env, no external I/O. Unit-testable without mocks.
 */
import type { OverrideCategory, OverrideComparison, OverrideEntry } from "@kuraka-control/contracts";

/** Render order for `sortEntries` — agents → skills → commands (§4.1). */
const CATEGORY_ORDER: Record<OverrideCategory, number> = {
  agents: 0,
  skills: 1,
  commands: 2,
};

/** Anchored, multiline — first match wins; never `yaml.parse` (the MANIFEST is not frontmatter). */
const SNAPSHOT_PATTERN = /^snapshot:\s*(\d{4}-\d{2}-\d{2})\s*$/m;

/** Strips the leading `<category>/` segment from a platform-relative rel_path. */
function _subPath(category: OverrideCategory, rel_path: string): string {
  const prefix = `${category}/`;
  return rel_path.startsWith(prefix) ? rel_path.slice(prefix.length) : rel_path;
}

/**
 * Maps a stored override's rel_path to its vault baseline rel_path, or null
 * when it does not map (AC4):
 *   agents/<n>.md            → agents/<n>.md
 *   commands/<n>.md          → commands/<n>.md
 *   skills/<n>/SKILL.md      → skills/<n>.md
 *   skills/<n>.md            → skills/<n>.md
 *   anything else            → null
 */
export function baselineRelPath(category: OverrideCategory, rel_path: string): string | null {
  const parts = _subPath(category, rel_path).split("/");
  const [first, second] = parts;

  if (category === "agents" || category === "commands") {
    return parts.length === 1 && first !== undefined && first.endsWith(".md")
      ? `${category}/${first}`
      : null;
  }

  // skills
  if (parts.length === 1 && first !== undefined && first.endsWith(".md")) return `skills/${first}`;
  if (parts.length === 2 && first !== undefined && second === "SKILL.md") return `skills/${first}.md`;
  return null;
}

/**
 * Display name for a row (AC4): `<n>` (no category prefix, no `.md`/`SKILL.md`
 * suffix) for the 4 cases that map; rel_path WITHOUT the category prefix otherwise.
 */
export function displayName(category: OverrideCategory, rel_path: string): string {
  const sub = _subPath(category, rel_path);
  const parts = sub.split("/");
  const [first, second] = parts;

  if (category === "agents" || category === "commands") {
    return parts.length === 1 && first !== undefined && first.endsWith(".md")
      ? first.slice(0, -3)
      : sub;
  }

  // skills
  if (parts.length === 1 && first !== undefined && first.endsWith(".md")) return first.slice(0, -3);
  if (parts.length === 2 && first !== undefined && second === "SKILL.md") return first;
  return sub;
}

export interface CompareOverrideInput {
  platform: string;
  overrideRead: "ok" | "failed";
  hash: string | null;
  baselineRelPath: string | null;
  baselineExists: boolean;
  baselineRead: "ok" | "failed" | "skipped";
  baselineHash: string | null;
}

/**
 * Total function over an override's comparison state — FROZEN evaluation
 * order (§1 D1, LL-004). Never throws; every input produces exactly one of
 * the 5 `OverrideComparison` values.
 */
export function compareOverride(input: CompareOverrideInput): OverrideComparison {
  if (input.overrideRead === "failed") return "unreadable";
  if (input.baselineRelPath === null || !input.baselineExists) return "no_baseline";
  if (input.platform !== "claude") return "not_comparable";
  if (input.baselineRead === "failed") return "unreadable";
  return input.hash === input.baselineHash ? "identical" : "divergent";
}

/**
 * Extracts the snapshot date from a MANIFEST.md body, verbatim. Never parses
 * as YAML — the MANIFEST is free-form markdown with a `snapshot: <date>` line.
 */
export function parseSnapshot(manifestText: string | null): string | null {
  if (manifestText === null) return null;
  const match = SNAPSHOT_PATTERN.exec(manifestText);
  return match?.[1] ?? null;
}

/** `"" → 0`; otherwise the number of `\n` plus 1 if the text does not end in `\n`. */
export function countLines(text: string): number {
  if (text === "") return 0;
  const newlineCount = (text.match(/\n/g) ?? []).length;
  return text.endsWith("\n") ? newlineCount : newlineCount + 1;
}

/** Category order agents → skills → commands, then rel_path ascending (§4.1). */
export function sortEntries(entries: OverrideEntry[]): OverrideEntry[] {
  return [...entries].sort((a, b) => {
    const categoryDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
    if (categoryDiff !== 0) return categoryDiff;
    return a.rel_path.localeCompare(b.rel_path);
  });
}
