/**
 * Repository — reads <projectDir>/cycles/<req>/{meta.yaml, RETRO-*.md, *-telemetry.json}
 * and returns raw (uncurated) per-cycle bundles (Story A / REQ-20260831-S6).
 *
 * Curation (yaml/JSON → typed Cycle) is delegated to `domain/cycles.ts` — this
 * file's only job is fs access plus the "a cycle never disappears" guarantee
 * (I-6): every dirent under `cycles/` produces exactly one RawCycleBundle,
 * degraded (fields null) rather than dropped, no matter which of its 3 files
 * is missing, unreadable, or fails to parse. Every read below is individually
 * try/caught for exactly this reason — the catch lives INSIDE the per-cycle
 * loop, never around it, so one bad file can't take a sibling cycle with it.
 *
 * `req` is ALWAYS the cycle's dirname from readdir — never meta.yaml's own
 * `req` field, which can drift from the directory name (I-1 sibling rule).
 *
 * `cycles/` absent or not-a-directory degrades to [] and NEVER throws (A3) —
 * this is a different failure class from an unreadable `projects/` dir
 * (VaultUnreadableError, thrown by `projectRegistry.findProjectDirByName`),
 * which this file never touches.
 */
import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import yaml from "yaml";
import type { RawCycleBundle } from "../domain/cycles.js";
import { readTextBounded } from "./boundedRead.js";

export type { RawCycleBundle };

/**
 * Walks `<projectDir>/cycles/`, returning one RawCycleBundle per cycle
 * subdirectory. Symlinked dirents are excluded automatically — a symlink
 * reports neither `isFile()` nor `isDirectory()` (I-2, same trap as
 * `layerReader.ts:145-147` / `projectRegistry.ts`).
 *
 * Never throws: an absent `cycles/` (ENOENT) or a non-directory `cycles/`
 * (ENOTDIR — a stray file named "cycles") both degrade to [].
 */
export async function readRawCycles(projectDir: string): Promise<RawCycleBundle[]> {
  const cyclesDir = path.join(projectDir, "cycles");

  let entries: Dirent[];
  try {
    entries = await fs.readdir(cyclesDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const cycleDirs = entries.filter((e) => e.isDirectory());

  const bundles: RawCycleBundle[] = [];
  for (const entry of cycleDirs) {
    const cycleDir = path.join(cyclesDir, entry.name);
    const [metaRaw, retro, telemetryRaw] = await Promise.all([
      _readMetaRaw(cycleDir),
      _readFirstRetro(cycleDir),
      _readFirstTelemetryRaw(cycleDir),
    ]);
    bundles.push({ req: entry.name, metaRaw, retro, telemetryRaw });
  }

  return bundles;
}

/** Reads meta.yaml and yaml.parses it. null on ENOENT/EACCES/YAMLParseError —
 *  all three collapse identically; `curateMeta` treats null as all-defaults. */
async function _readMetaRaw(cycleDir: string): Promise<unknown> {
  try {
    const content = await readTextBounded(path.join(cycleDir, "meta.yaml"));
    // Default yaml schema (no customTags): a bare date like 2026-07-30 stays a
    // string (verified 187/187 in the freeze's probe) — NEVER enable timestamps.
    return yaml.parse(content);
  } catch {
    return null;
  }
}

/** Reads the FIRST `RETRO-*.md` in readdir order. null when absent/unreadable. */
async function _readFirstRetro(cycleDir: string): Promise<string | null> {
  const name = await _firstMatchingFile(
    cycleDir,
    (n) => n.startsWith("RETRO-") && n.endsWith(".md"),
  );
  if (name === null) return null;
  try {
    return await readTextBounded(path.join(cycleDir, name));
  } catch {
    return null;
  }
}

/** Reads + JSON.parses the FIRST `*-telemetry.json` in readdir order.
 *  null when absent, unreadable, or invalid JSON. */
async function _readFirstTelemetryRaw(cycleDir: string): Promise<unknown> {
  const name = await _firstMatchingFile(cycleDir, (n) => n.endsWith("-telemetry.json"));
  if (name === null) return null;
  try {
    const content = await readTextBounded(path.join(cycleDir, name));
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/** Returns the first FILE dirent name (readdir order) matching `pred`, or null.
 *  A failed readdir on the cycle dir itself (e.g. removed mid-walk) → null. */
async function _firstMatchingFile(
  cycleDir: string,
  pred: (name: string) => boolean,
): Promise<string | null> {
  let entries: Dirent[];
  try {
    entries = await fs.readdir(cycleDir, { withFileTypes: true });
  } catch {
    return null;
  }
  const match = entries.find((e) => e.isFile() && pred(e.name));
  return match?.name ?? null;
}
