/**
 * Repository — reads <projectDir>/overrides/<platform>/{agents,skills,commands}/**
 * and returns typed OverridePlatform[] (Story A / REQ-20260901-S7,
 * SCHEMA-FROZEN-REQ-20260901-S7.md §5.1).
 *
 * Paths are composed EXCLUSIVELY from `projectDir` (already resolved by
 * `findProjectDirByName`, I-1) + names returned by `readdir` — `:name` never
 * enters a path here (I-A1). Symlinked dirents report neither `isFile()` nor
 * `isDirectory()` (same trap as `layerReader.ts` / `projectRegistry.ts`), so
 * they are excluded from the walk automatically (I-A2).
 *
 * Fault tolerance: a category dir absent (ENOENT) is normal — skipped,
 * siblings continue. Any OTHER readdir error at the category level (EACCES)
 * makes the WHOLE platform unreadable — omitted with stderr, other platforms
 * served (AC9). Deeper subdirectory failures degrade silently (per-element).
 *
 * `not_comparable` platforms (§1 D1, I-A3) never read the baseline TEXT — only
 * `fs.stat` for `baseline_exists`; the vault text is read only for `claude`.
 */
import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { OverrideCategory, OverrideEntry, OverridePlatform } from "@kuraka-control/contracts";
import { readBufferBounded, readTextBounded } from "./boundedRead.js";
import {
  baselineRelPath,
  compareOverride,
  countLines,
  displayName,
  parseSnapshot,
  sortEntries,
} from "../domain/overrides.js";

/** Per-platform cap on total entries walked (§1 ENMIENDA-1 / freeze §5.1). */
export const MAX_OVERRIDE_ENTRIES = 500;

/** Max directory nesting under a category dir before a file is reachable. */
export const MAX_CATEGORY_DEPTH = 3;

const CATEGORIES: OverrideCategory[] = ["agents", "skills", "commands"];

interface WalkState {
  count: number;
  truncated: boolean;
}

interface WalkedEntry {
  category: OverrideCategory;
  relPath: string; // POSIX, relative to the platform dir (e.g. "skills/x/SKILL.md")
  absPath: string;
}

/** Walks `<projectDir>/overrides/` → one OverridePlatform per subdir, sorted.
 *  Never throws: an absent `overrides/` degrades to `[]`. */
export async function listOverridePlatforms(
  projectDir: string,
  vaultRoot: string,
): Promise<OverridePlatform[]> {
  const overridesRoot = path.join(projectDir, "overrides");

  let rootEntries: Dirent[];
  try {
    rootEntries = await fs.readdir(overridesRoot, { withFileTypes: true });
  } catch {
    return [];
  }

  const platformNames = rootEntries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));

  const platforms: OverridePlatform[] = [];
  for (const platform of platformNames) {
    const result = await _readPlatform(path.join(overridesRoot, platform), platform, vaultRoot);
    if (result !== null) platforms.push(result);
  }
  return platforms;
}

/** Reads one platform dir. Returns null (+ stderr) when unreadable (AC9). */
async function _readPlatform(
  platformDir: string,
  platform: string,
  vaultRoot: string,
): Promise<OverridePlatform | null> {
  try {
    const snapshot = await _readSnapshot(platformDir);
    const state: WalkState = { count: 0, truncated: false };
    const walked: WalkedEntry[] = [];

    for (const category of CATEGORIES) {
      if (state.truncated) break;
      const catDir = path.join(platformDir, category);
      let catEntries: Dirent[];
      try {
        catEntries = await fs.readdir(catDir, { withFileTypes: true });
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") continue; // absent — normal
        throw err; // EACCES etc — whole platform is unreadable
      }
      await _walkEntries(catDir, catEntries, category, "", 0, state, walked);
    }

    const entries = await Promise.all(walked.map((w) => _buildEntry(w, platform, vaultRoot)));
    return { platform, snapshot, entries: sortEntries(entries), truncated: state.truncated };
  } catch (err) {
    process.stderr.write(
      `[overridesReader] platform unreadable: ${platform}: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    return null;
  }
}

/** MANIFEST.md → parseSnapshot. Absent/unreadable/too-large → null (never throws). */
async function _readSnapshot(platformDir: string): Promise<string | null> {
  try {
    return parseSnapshot(await readTextBounded(path.join(platformDir, "MANIFEST.md")));
  } catch {
    return null;
  }
}

/** Recursive walk of one dir's already-fetched dirents into `out`, bounded by
 *  MAX_CATEGORY_DEPTH / MAX_OVERRIDE_ENTRIES (mutate `state`, platform-wide).
 *  A subdir whose own readdir fails degrades silently (per-element). */
async function _walkEntries(
  absDir: string,
  entries: Dirent[],
  category: OverrideCategory,
  relPrefix: string,
  depth: number,
  state: WalkState,
  out: WalkedEntry[],
): Promise<void> {
  const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of sorted) {
    if (state.truncated) return;

    if (entry.isFile()) {
      if (state.count >= MAX_OVERRIDE_ENTRIES) {
        state.truncated = true;
        process.stderr.write(`[overridesReader] entry cap (${MAX_OVERRIDE_ENTRIES}) reached under ${category}\n`);
        return;
      }
      state.count++;
      const relPath = relPrefix ? `${category}/${relPrefix}/${entry.name}` : `${category}/${entry.name}`;
      out.push({ category, relPath, absPath: path.join(absDir, entry.name) });
    } else if (entry.isDirectory()) {
      if (depth >= MAX_CATEGORY_DEPTH) {
        state.truncated = true;
        process.stderr.write(`[overridesReader] depth exceeded under ${category}\n`);
        return;
      }
      const childAbs = path.join(absDir, entry.name);
      let childEntries: Dirent[];
      try {
        childEntries = await fs.readdir(childAbs, { withFileTypes: true });
      } catch {
        continue; // per-element degrade — subtree skipped, siblings continue
      }
      const nextPrefix = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      await _walkEntries(childAbs, childEntries, category, nextPrefix, depth + 1, state, out);
    }
    // Symlinks: neither isFile() nor isDirectory() — excluded from the walk (I-A2).
  }
}

interface ResolvedBaseline {
  baseline_rel_path: string | null;
  baseline_exists: boolean;
  baseline_lines: number | null;
  baselineRead: "ok" | "failed" | "skipped";
  baselineHash: string | null;
}

/** Stats + (claude-only) reads the vault baseline for one entry (D1.a, I-A3). */
async function _resolveBaseline(
  category: OverrideCategory,
  relPath: string,
  platform: string,
  vaultRoot: string,
): Promise<ResolvedBaseline> {
  const baseline_rel_path = baselineRelPath(category, relPath);
  const result: ResolvedBaseline = {
    baseline_rel_path,
    baseline_exists: false,
    baseline_lines: null,
    baselineRead: "skipped",
    baselineHash: null,
  };
  if (baseline_rel_path === null) return result;

  const baselineAbs = path.join(vaultRoot, baseline_rel_path);
  try {
    result.baseline_exists = (await fs.stat(baselineAbs)).isFile();
  } catch {
    result.baseline_exists = false;
  }

  // D1.a: not_comparable cuts BEFORE reading the baseline TEXT — the real
  // render for a non-claude mount lives outside the vault (project manifest).
  if (result.baseline_exists && platform === "claude") {
    try {
      const text = await readTextBounded(baselineAbs);
      result.baselineRead = "ok";
      result.baselineHash = hash12(Buffer.from(text, "utf8"));
      result.baseline_lines = countLines(text);
    } catch (err) {
      result.baselineRead = "failed";
      process.stderr.write(
        `[overridesReader] unreadable: ${baselineAbs}: ${err instanceof Error ? err.message : String(err)}\n`,
      );
    }
  }
  return result;
}

/** Builds one OverrideEntry: hashes the stored override, resolves the baseline. */
async function _buildEntry(
  walked: WalkedEntry,
  platform: string,
  vaultRoot: string,
): Promise<OverrideEntry> {
  const { category, relPath, absPath } = walked;

  let overrideRead: "ok" | "failed" = "ok";
  let hash: string | null = null;
  let size_bytes: number | null = null;
  let lines: number | null = null;
  try {
    const buf = await readBufferBounded(absPath);
    hash = hash12(buf);
    size_bytes = buf.byteLength;
    lines = countLines(buf.toString("utf8"));
  } catch (err) {
    overrideRead = "failed";
    process.stderr.write(
      `[overridesReader] unreadable: ${absPath}: ${err instanceof Error ? err.message : String(err)}\n`,
    );
  }

  const baseline = await _resolveBaseline(category, relPath, platform, vaultRoot);
  const comparison = compareOverride({
    platform,
    overrideRead,
    hash,
    baselineRelPath: baseline.baseline_rel_path,
    baselineExists: baseline.baseline_exists,
    baselineRead: baseline.baselineRead,
    baselineHash: baseline.baselineHash,
  });

  return {
    category,
    rel_path: relPath,
    name: displayName(category, relPath),
    hash,
    size_bytes,
    lines,
    baseline_rel_path: baseline.baseline_rel_path,
    baseline_exists: baseline.baseline_exists,
    baseline_lines: baseline.baseline_lines,
    comparison,
  };
}

/** sha256 hex, first 12 chars — exported for reuse by `overrideDiffReader.ts`
 *  (Story D / SCHEMA-FROZEN-REQ-20260903-S7b.md §4.2: "hash12 se EXPORTA
 *  desde overridesReader.ts", 2 real consumers, rules/18 §4 exception). */
export function hash12(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 12);
}
