/**
 * Repository — reads one override/baseline pair and computes their diff
 * (Story D / REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §4.2).
 *
 * Containment mirrors `layerReader.readLayerFile`'s 5-step algorithm (SEC1-9)
 * but is REPLICATED, not reused: the root differs (`<projectDir>/overrides/
 * <platform>/`, not the project layer) and the contract differs (no
 * `too_large` state here — I-D2). `platform` is resolved against the
 * `readdir` DIRENTS of `<projectDir>/overrides` and only ever COMPARED
 * (`===`) — the request value never enters a path (I-D1). `not_comparable`
 * NEVER reads the baseline TEXT (only `fs.stat`, mirroring S7 D1.a) — I-D3.
 */
import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import type { DiffHunk, OverrideCategory, OverrideComparison } from "@kuraka-control/contracts";
import { OverrideCategory as OverrideCategorySchema } from "@kuraka-control/contracts";
import { readBufferBounded, readTextBounded } from "./boundedRead.js";
import { hash12 } from "./overridesReader.js";
import { baselineRelPath, compareOverride, countLines } from "../domain/overrides.js";
import { diffTexts } from "../domain/overrideDiff.js";

export interface OverridePairResult {
  platform: string; // dirent.name, echoed — never the raw request value
  rel_path: string; // = the validated rel, echoed
  baseline_rel_path: string | null;
  comparison: OverrideComparison;
  baseline_lines: number | null;
  override_lines: number | null;
  hunks: DiffHunk[];
  truncated: boolean;
  empty: boolean;
}

export type ReadOverridePairResult = "BAD_REQUEST" | "FORBIDDEN" | "NOT_FOUND" | OverridePairResult;

type ValidateRelResult = "BAD_REQUEST" | "FORBIDDEN" | "NOT_FOUND" | { category: OverrideCategory };

/** Step 1 (no fs touch) + category check — mirrors `readLayerFile` Step 1. */
function _validateRel(rel: string): ValidateRelResult {
  if (rel === "") return "BAD_REQUEST";
  if (rel.includes("\0")) return "FORBIDDEN";
  if (path.isAbsolute(rel)) return "FORBIDDEN";
  if (/^[A-Za-z]:[\\/]/.test(rel)) return "FORBIDDEN";
  const normalized = path.normalize(rel);
  if (normalized.startsWith("..")) return "FORBIDDEN";
  if (normalized.split(path.sep).includes("..")) return "FORBIDDEN";

  const category = rel.split("/")[0];
  if (!OverrideCategorySchema.options.includes(category as OverrideCategory)) return "NOT_FOUND";
  return { category: category as OverrideCategory };
}

/** Finds the platform dirent under `<projectDir>/overrides` by exact-name
 *  match (I-D1: `platform` is only ever compared, never joined). */
async function _findPlatformDir(
  projectDir: string,
  platform: string,
): Promise<{ root: string; direntName: string } | "NOT_FOUND"> {
  const overridesRoot = path.join(projectDir, "overrides");
  let rootEntries: Dirent[];
  try {
    rootEntries = await fs.readdir(overridesRoot, { withFileTypes: true });
  } catch {
    return "NOT_FOUND";
  }
  const dirent = rootEntries.find((e) => e.isDirectory() && e.name === platform);
  if (dirent === undefined) return "NOT_FOUND";
  return { root: path.join(overridesRoot, dirent.name), direntName: dirent.name };
}

/** Steps 2-5 of the containment algorithm: resolve, realpath both sides,
 *  boundary check, must-be-a-regular-file. */
async function _resolveContained(root: string, rel: string): Promise<string | "FORBIDDEN" | "NOT_FOUND"> {
  const candidate = path.resolve(root, rel);

  let realRoot: string;
  let realTarget: string;
  try {
    realRoot = await fs.realpath(root);
  } catch {
    return "NOT_FOUND";
  }
  try {
    realTarget = await fs.realpath(candidate);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return "NOT_FOUND";
    if (code === "EACCES") return "FORBIDDEN";
    return "NOT_FOUND";
  }

  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    return "FORBIDDEN";
  }

  // F5: the target can vanish between the realpath above and this stat (a
  // TOCTOU window, not hypothetical — override files are edited on disk
  // while the app is running). An unguarded rejection here would crash the
  // Node 22 process; treat it the same as "never existed".
  let stat: Awaited<ReturnType<typeof fs.stat>>;
  try {
    stat = await fs.stat(realTarget);
  } catch {
    return "NOT_FOUND";
  }
  if (!stat.isFile()) return "FORBIDDEN";
  return realTarget;
}

/**
 * Reads `<projectDir>/overrides/<platform>/<rel>`, compares it against its
 * vault baseline (`<vaultRoot>/<baselineRelPath>`), and computes the diff
 * when `comparison === "divergent"`. Never throws for a contained,
 * regular-file target — fs faults surface as one of the 3 sentinels.
 */
export async function readOverridePair(
  projectDir: string,
  vaultRoot: string,
  platform: string,
  rel: string,
): Promise<ReadOverridePairResult> {
  const platformDir = await _findPlatformDir(projectDir, platform);
  if (platformDir === "NOT_FOUND") return "NOT_FOUND";

  const validated = _validateRel(rel);
  if (validated === "BAD_REQUEST" || validated === "FORBIDDEN" || validated === "NOT_FOUND") return validated;

  const realTarget = await _resolveContained(platformDir.root, rel);
  if (realTarget === "FORBIDDEN" || realTarget === "NOT_FOUND") return realTarget;

  return _buildResult(realTarget, platformDir.direntName, rel, validated.category, vaultRoot, platform);
}

interface ReadFileState {
  read: "ok" | "failed" | "skipped";
  text: string | null;
  hash: string | null;
  lines: number | null;
}

/** Reads + hashes the stored override file (never "skipped" — always attempted). */
async function _readOverride(overrideAbs: string): Promise<ReadFileState> {
  try {
    const buf = await readBufferBounded(overrideAbs);
    const text = buf.toString("utf8");
    return { read: "ok", text, hash: hash12(buf), lines: countLines(text) };
  } catch (err) {
    process.stderr.write(
      `[overrideDiffReader] unreadable override: ${overrideAbs}: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    return { read: "failed", text: null, hash: null, lines: null };
  }
}

/** D1.a: the baseline TEXT is read only when it exists AND `platform ===
 *  "claude"` — a non-claude mount's real render lives outside the vault. */
async function _readBaseline(
  category: OverrideCategory,
  rel: string,
  platform: string,
  vaultRoot: string,
): Promise<{ baseline_rel_path: string | null; exists: boolean } & ReadFileState> {
  const baseline_rel_path = baselineRelPath(category, rel);
  if (baseline_rel_path === null) {
    return { baseline_rel_path, exists: false, read: "skipped", text: null, hash: null, lines: null };
  }

  const baselineAbs = path.join(vaultRoot, baseline_rel_path);
  let exists: boolean;
  try {
    exists = (await fs.stat(baselineAbs)).isFile();
  } catch {
    exists = false;
  }
  if (!exists || platform !== "claude") {
    return { baseline_rel_path, exists, read: "skipped", text: null, hash: null, lines: null };
  }

  try {
    const text = await readTextBounded(baselineAbs);
    return { baseline_rel_path, exists, read: "ok", text, hash: hash12(Buffer.from(text, "utf8")), lines: countLines(text) };
  } catch (err) {
    process.stderr.write(
      `[overrideDiffReader] unreadable baseline: ${baselineAbs}: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    return { baseline_rel_path, exists, read: "failed", text: null, hash: null, lines: null };
  }
}

async function _buildResult(
  overrideAbs: string,
  direntName: string,
  rel: string,
  category: OverrideCategory,
  vaultRoot: string,
  platform: string,
): Promise<OverridePairResult> {
  const override = await _readOverride(overrideAbs);
  const baseline = await _readBaseline(category, rel, platform, vaultRoot);

  const comparison = compareOverride({
    platform,
    overrideRead: override.read === "ok" ? "ok" : "failed",
    hash: override.hash,
    baselineRelPath: baseline.baseline_rel_path,
    baselineExists: baseline.exists,
    baselineRead: baseline.read,
    baselineHash: baseline.hash,
  });

  let hunks: DiffHunk[] = [];
  let truncated = false;
  if (comparison === "divergent" && baseline.text !== null && override.text !== null) {
    const diff = diffTexts(baseline.text, override.text);
    hunks = diff.hunks;
    truncated = diff.truncated;
  }

  return {
    platform: direntName,
    rel_path: rel,
    baseline_rel_path: baseline.baseline_rel_path,
    comparison,
    baseline_lines: baseline.lines,
    override_lines: override.lines,
    hunks,
    truncated,
    empty: hunks.length === 0,
  };
}
