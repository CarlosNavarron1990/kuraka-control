/**
 * Repository — stats the registry's `path:` and reads `.git/HEAD` +
 * `backup.yaml` for the registry drift check (Story C / REQ-20260901-S7,
 * SCHEMA-FROZEN-REQ-20260901-S7.md §5.2).
 *
 * `probeRegisteredPath` is the ONLY place in the whole S7-C surface that
 * touches a filesystem location OUTSIDE the vault: the path it stats is
 * `ProjectSummary.path` — the project's own frontmatter-declared location,
 * NEVER the request `:name` (I-C2). `.git/HEAD` is read through
 * `readTextBounded` (Story B), which guards a planted FIFO via
 * `stat.isFile()` before the file's contents are ever loaded. The raw
 * content of `.git/HEAD` never leaves this module — only the capture group
 * extracted by `parseGitHead` does (I-C3).
 *
 * Read-only: no `writeFile`/`mkdir`/`rm`/`spawn` anywhere in this file (I-C1).
 */
import fs from "node:fs/promises";
import path from "node:path";
import yaml from "yaml";
import { readTextBounded } from "./boundedRead.js";
import { parseGitHead, parseLastBranch } from "../domain/registryPath.js";

export interface RegistryPathProbeResult {
  exists: boolean | null;
  is_directory: boolean | null;
  head_branch: string | null;
}

/**
 * Stats `registeredPath` and, when it is a directory, reads its `.git/HEAD`.
 *
 * `stat` failing with ENOENT/ENOTDIR is a normal, frequent state (a dead
 * registry entry) → `exists:false`. Any OTHER stat failure (e.g. EACCES) →
 * `exists:null` + stderr — a permission error must never render as "the
 * path does not exist" (E-9 / I-C4).
 *
 * Any failure reading `.git/HEAD` — absent, a `.git` FILE from a worktree
 * checkout (surfaces as ENOTDIR here), `FileTooLargeError`,
 * `NotRegularFileError` — collapses to `head_branch:null`; nothing propagates.
 */
export async function probeRegisteredPath(
  registeredPath: string,
): Promise<RegistryPathProbeResult> {
  // The contract's `path` is an unrefined `z.string()` (F5) — a relative
  // value would resolve against the server's cwd and stat the WRONG
  // directory while still returning a confident ok/missing verdict. Refuse
  // to stat it; the caller's classifier reads all-null as `unverified`.
  if (!path.isAbsolute(registeredPath)) {
    process.stderr.write(`[registryPathProbe] refusing relative path: ${registeredPath}\n`);
    return { exists: null, is_directory: null, head_branch: null };
  }

  let stat;
  try {
    stat = await fs.stat(registeredPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      return { exists: false, is_directory: null, head_branch: null };
    }
    process.stderr.write(
      `[registryPathProbe] stat failed for ${registeredPath}: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    return { exists: null, is_directory: null, head_branch: null };
  }

  if (!stat.isDirectory()) {
    return { exists: true, is_directory: false, head_branch: null };
  }

  let head_branch: string | null = null;
  try {
    const raw = await readTextBounded(path.join(registeredPath, ".git", "HEAD"));
    head_branch = parseGitHead(raw);
  } catch {
    head_branch = null;
  }

  return { exists: true, is_directory: true, head_branch };
}

export interface BackupYamlInfo {
  last_backup_branch: string | null;
  last_backup: string | null;
}

/**
 * Reads `<projectDir>/backup.yaml` — `projectDir` is the VAULT STORE
 * directory (`findProjectDirByName`), NOT `registeredPath` — and extracts
 * `last_branch`/`last_backup`. Absent file, unreadable, or malformed YAML
 * all degrade to `{ null, null }`: a project that was never backed up is a
 * normal state, not an error.
 */
export async function readBackupYaml(projectDir: string): Promise<BackupYamlInfo> {
  try {
    const content = await readTextBounded(path.join(projectDir, "backup.yaml"));
    const parsed = yaml.parse(content) as unknown;
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { last_backup_branch: null, last_backup: null };
    }
    const record = parsed as Record<string, unknown>;
    const last_backup_branch = parseLastBranch(record["last_branch"]);
    const rawLastBackup = record["last_backup"];
    const last_backup =
      typeof rawLastBackup === "string" && rawLastBackup.trim() !== "" ? rawLastBackup : null;
    return { last_backup_branch, last_backup };
  } catch {
    return { last_backup_branch: null, last_backup: null };
  }
}
