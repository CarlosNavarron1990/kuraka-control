/**
 * Repository — reads <vault>/projects/<slug>/registry.md and returns ProjectSummary[].
 *
 * Fs access is isolated here; domain layer stays pure.
 * Per-entry faults (missing registry.md, bad YAML, missing name) are skipped (stderr log).
 * Dir missing/unreadable throws VaultUnreadableError for the route to map to 500.
 */
import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parseProjectFrontmatter } from "../domain/project.js";
import type { ProjectSummary } from "@kuraka-control/contracts";
import { readTextBounded } from "./boundedRead.js";

/** Typed error thrown when the vault projects directory is missing or unreadable. */
export class VaultUnreadableError extends Error {
  readonly vaultPath: string;

  constructor(vaultPath: string, cause?: unknown) {
    super(`Cannot read the Kuraka vault projects directory at: ${vaultPath}`);
    this.name = "VaultUnreadableError";
    this.vaultPath = vaultPath;
    if (cause instanceof Error) {
      this.cause = cause;
    }
  }
}

export interface ProjectRegistryOptions {
  /** Absolute path to the vault root (injected so tests can use a temp dir). */
  vaultRoot: string;
}

/**
 * Walks the directories of `<vaultRoot>/projects/`, reads each
 * `<dir>/registry.md`, parses frontmatter, and returns all valid
 * ProjectSummary records. Directories without registry.md and malformed
 * files are skipped (logged to stderr). Loose .md files at the flat level
 * are ignored. Symlinks in projects/ are not followed.
 *
 * @throws {VaultUnreadableError} when the projects directory is missing or unreadable.
 */
export async function listProjects(
  options: ProjectRegistryOptions,
): Promise<ProjectSummary[]> {
  const projectsDir = path.join(options.vaultRoot, "projects");

  let entries: Dirent[];
  try {
    entries = await fs.readdir(projectsDir, { withFileTypes: true });
  } catch (err) {
    throw new VaultUnreadableError(options.vaultRoot, err);
  }

  // Symlinked dirents report neither isFile() nor isDirectory() (Node dirent
  // trap — see layerReader.ts:145-147); symlinks in projects/ are deliberately
  // not followed (path containment).
  const projectDirs = entries.filter((e) => e.isDirectory());

  const results: ProjectSummary[] = [];

  for (const entry of projectDirs) {
    const filePath = path.join(projectsDir, entry.name, "registry.md");
    try {
      const content = await readTextBounded(filePath);
      const parsed = matter(content);
      const summary = parseProjectFrontmatter(parsed.data);
      if (summary === null) {
        process.stderr.write(
          `[projectRegistry] skipped ${entry.name}: invalid or missing required fields\n`,
        );
        continue;
      }
      results.push(summary);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        process.stderr.write(
          `[projectRegistry] skipped ${entry.name}: no registry.md\n`,
        );
      } else {
        process.stderr.write(
          `[projectRegistry] skipped ${entry.name}: ${err instanceof Error ? err.message : String(err)}\n`,
        );
      }
    }
  }

  return results;
}

/**
 * Resolves a project `:name` to its VAULT STORE directory
 * (`<vaultRoot>/projects/<dirname>` — the sibling of `registry.md`, `cycles/`,
 * `layer/`, etc. written by `kuraka-backup.py`), NOT the project's own
 * filesystem path (`ProjectSummary.path`, an untrusted-shape string from the
 * project's own frontmatter — see `projectReader.findProjectByName`).
 *
 * Invariant I-1 (structural, not memorable): the returned path is composed
 * EXCLUSIVELY from `vaultRoot` + strings returned by `readdir` — the request
 * `:name` is only ever COMPARED (`===`) against each dir's frontmatter
 * `name`, never concatenated into a path.
 *
 * Reuses the `listProjects` walk semantics: only dirents with `isDirectory()`
 * are considered (a symlinked dirent reports neither `isFile()` nor
 * `isDirectory()`, so symlinks are excluded automatically — same trap as
 * `layerReader.ts:145-147`). A dir without a readable/valid `registry.md` is
 * skipped (mirrors `listProjects`'s per-entry fault tolerance).
 *
 * On a duplicate `name` across two directories' frontmatter (0 live
 * instances today — this is a mechanism guarantee, not a live case), the
 * FIRST match in readdir order wins; later duplicates are logged to stderr
 * and otherwise ignored.
 *
 * Returns null when no directory's frontmatter `name` matches.
 * @throws {VaultUnreadableError} when `<vaultRoot>/projects` itself is missing/unreadable.
 */
export async function findProjectDirByName(
  name: string,
  options: ProjectRegistryOptions,
): Promise<string | null> {
  const projectsDir = path.join(options.vaultRoot, "projects");

  let entries: Dirent[];
  try {
    entries = await fs.readdir(projectsDir, { withFileTypes: true });
  } catch (err) {
    throw new VaultUnreadableError(options.vaultRoot, err);
  }

  const projectDirs = entries.filter((e) => e.isDirectory());

  let found: string | null = null;

  for (const entry of projectDirs) {
    const filePath = path.join(projectsDir, entry.name, "registry.md");
    let summary: ProjectSummary | null;
    try {
      const content = await readTextBounded(filePath);
      summary = parseProjectFrontmatter(matter(content).data);
    } catch {
      // Missing/unreadable registry.md — skip (listProjects already logs this class).
      continue;
    }
    if (summary === null || summary.name !== name) continue;

    if (found === null) {
      // Path composed EXCLUSIVELY of vaultRoot + the readdir dirent name (I-1) —
      // never the frontmatter `path` field, which points at the project's OWN
      // filesystem location and is untrusted-shape data.
      found = path.join(projectsDir, entry.name);
    } else {
      process.stderr.write(
        `[projectRegistry] duplicate name "${name}" found in ${entry.name}; keeping first match\n`,
      );
    }
  }

  return found;
}
