/**
 * Domain layer — pure `.git/HEAD` / `backup.yaml` parsing and the registry
 * drift state machine (Story C / REQ-20260901-S7,
 * SCHEMA-FROZEN-REQ-20260901-S7.md §1 D3 + §4.2).
 *
 * No fs, no process.env, no external I/O. Unit-testable without mocks.
 */
import type { RegistryPathStatus } from "@kuraka-control/contracts";

/** Anchored: only a genuine `ref: refs/heads/<branch>` line yields a branch. */
const REF_PATTERN = /^ref:\s*refs\/heads\/(\S+)$/;

/** Framework sentinel for "no git" (`kuraka_common.py:118`) — never a branch. */
const NO_GIT_SENTINEL = "(no-git)";

/** A branch name past this length is treated as noise, not a real branch. */
const MAX_BRANCH_LENGTH = 255;

/**
 * Parses the first line of a `.git/HEAD` file into a branch name, or null
 * when the ref cannot be interpreted as `refs/heads/<branch>` — detached
 * HEAD (a bare commit hash), a worktree's `gitdir: …` pointer file (read by
 * mistake), an absent/empty file, or a match whose branch group exceeds
 * `MAX_BRANCH_LENGTH`. Never throws.
 */
export function parseGitHead(raw: string | null): string | null {
  if (raw === null) return null;

  const firstLine = (raw.split("\n")[0] ?? "").trim();
  if (firstLine === "") return null;

  const match = REF_PATTERN.exec(firstLine);
  if (match === null) return null;

  const branch = match[1];
  if (branch === undefined || branch.length > MAX_BRANCH_LENGTH) return null;

  return branch;
}

/**
 * Normalizes `backup.yaml`'s `last_branch` field: only a non-blank string
 * that is not the framework's `(no-git)` sentinel counts as a branch — a
 * project whose last backup ran with no git repo has no branch to compare,
 * not a branch literally named "(no-git)" (E-10).
 */
export function parseLastBranch(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" && v !== NO_GIT_SENTINEL ? v : null;
}

export interface ClassifyRegistryPathInput {
  exists: boolean | null;
  is_directory: boolean | null;
  head_branch: string | null;
  last_backup_branch: string | null;
}

/**
 * Total function over the registry-path drift state — FROZEN precedence
 * order (§1 D3 / §4.2). Never throws; every input produces exactly one of
 * the 5 `RegistryPathStatus` values.
 *
 *   1. exists === false        → missing
 *   2. exists === null         → unverified   (stat failed for a reason
 *                                               other than ENOENT/ENOTDIR —
 *                                               e.g. EACCES — never "missing")
 *   3. is_directory === false  → not_directory
 *   4. head null || last null  → unverified
 *   5. head === last           → ok
 *   6. otherwise                → branch_differs
 */
export function classifyRegistryPath(c: ClassifyRegistryPathInput): RegistryPathStatus {
  if (c.exists === false) return "missing";
  if (c.exists === null) return "unverified";
  if (c.is_directory === false) return "not_directory";
  if (c.head_branch === null || c.last_backup_branch === null) return "unverified";
  return c.head_branch === c.last_backup_branch ? "ok" : "branch_differs";
}
