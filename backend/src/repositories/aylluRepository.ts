/**
 * Ayllu repository — the ONLY file in this feature that touches `fs`
 * (freeze section 4). `node:fs` is imported as a namespace/default object
 * (F-2, PINNED): a named import (`import { readFileSync }`) would make
 * `vi.spyOn(fs, "readFileSync")` silently fail to intercept in tests.
 *
 * Every export takes `vaultRoot: string` explicitly — no function here
 * reads `process.env`/`env.vaultRoot` (AC 1, D5).
 */
import fs from "node:fs";
import path from "node:path";
import { AGENT_KEY_PATTERN, AylluDocKind } from "@kuraka-control/contracts";

/** Vault subdirectory per doc kind — the single source for this mapping (AC 15.3). */
export const DOC_KIND_DIRS: Record<AylluDocKind, string> = {
  agent: "agents",
  skill: "skills",
  command: "commands",
};

/** Typed refusal errors, mapped to the HTTP envelope by the route layer (AC 20). */
export class BadRequestError extends Error {}
export class NotFoundError extends Error {}
export class VaultUnreadableError extends Error {}

/**
 * Refuses if `vaultRoot` itself is missing or not a directory — a
 * misconfigured `KURAKA_VAULT` must never render as a healthy empty map
 * (freeze section 3 refinement).
 */
export function checkVaultRoot(vaultRoot: string): void {
  let stat: fs.Stats;
  try {
    stat = fs.statSync(vaultRoot);
  } catch {
    throw new VaultUnreadableError(`vault root not found: ${vaultRoot}`);
  }
  if (!stat.isDirectory()) {
    throw new VaultUnreadableError(`vault root is not a directory: ${vaultRoot}`);
  }
}

/**
 * Lists `.md` ids in `dir`. Symlink dirents are explicitly excluded
 * (`dirent.isSymbolicLink()`, AC 2 — the S4 lesson: a symlink dirent
 * reports neither `isFile()` nor `isDirectory()`). A missing `dir` yields
 * `[]` (the "empty catalog" case, AC 13); any other read error (e.g.
 * `EACCES`) is a loud refusal, never a silent empty result.
 */
function listMdIds(dir: string): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new VaultUnreadableError(`cannot read directory: ${dir}`);
  }
  return entries
    .filter((d) => !d.isSymbolicLink() && d.isFile() && d.name.endsWith(".md"))
    .map((d) => path.basename(d.name, ".md"))
    .sort();
}

function readRawFile(filePath: string): string {
  return fs.readFileSync(filePath, "utf-8");
}

export function listAgentIds(vaultRoot: string): string[] {
  return listMdIds(path.join(vaultRoot, DOC_KIND_DIRS.agent));
}
export function listSkillIds(vaultRoot: string): string[] {
  return listMdIds(path.join(vaultRoot, DOC_KIND_DIRS.skill));
}
export function listCommandIds(vaultRoot: string): string[] {
  return listMdIds(path.join(vaultRoot, DOC_KIND_DIRS.command));
}

export function readAgentRaw(vaultRoot: string, id: string): string {
  return readRawFile(path.join(vaultRoot, DOC_KIND_DIRS.agent, `${id}.md`));
}
export function readSkillRaw(vaultRoot: string, id: string): string {
  return readRawFile(path.join(vaultRoot, DOC_KIND_DIRS.skill, `${id}.md`));
}
export function readCommandRaw(vaultRoot: string, id: string): string {
  return readRawFile(path.join(vaultRoot, DOC_KIND_DIRS.command, `${id}.md`));
}

/** `suite` = trimmed `SUITE-VERSION` content; `""` if missing/unreadable (freeze 2.1). */
export function readSuiteVersion(vaultRoot: string): string {
  try {
    return fs.readFileSync(path.join(vaultRoot, "SUITE-VERSION"), "utf-8").trim();
  } catch {
    return "";
  }
}

/**
 * `readDoc` — the containment mechanism, FROZEN VERBATIM from AC 15 / freeze
 * section 4.1 (7 steps, in this exact order, before any read). Must be safe
 * to call directly without going through the route (AC 19).
 */
export function readDoc(vaultRoot: string, kind: AylluDocKind, id: string): string {
  // Step 1 — kind shape
  const kindResult = AylluDocKind.safeParse(kind);
  if (!kindResult.success) {
    throw new BadRequestError(`invalid kind: ${String(kind)}`);
  }
  // Step 2 — id shape
  if (!AGENT_KEY_PATTERN.test(id)) {
    throw new BadRequestError(`invalid id: ${id}`);
  }

  // Step 3 — candidate path
  const kindDir = DOC_KIND_DIRS[kindResult.data];
  const candidate = path.join(vaultRoot, kindDir, `${id}.md`);

  // Step 4 — realpath the candidate; ENOENT is a plain 404 (nothing to escape)
  let real: string;
  try {
    real = fs.realpathSync(candidate);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      throw new NotFoundError(`not found: ${kind}/${id}`);
    }
    throw new VaultUnreadableError(`cannot resolve: ${candidate}`);
  }

  // Step 5 — parent equality against the REAL kind directory (catches `..`
  // escapes past the regex AND a symlinked `.md` whose real target lives
  // outside the kind directory). Never distinguishable from "missing".
  let realKindDir: string;
  try {
    realKindDir = fs.realpathSync(path.join(vaultRoot, kindDir));
  } catch {
    throw new VaultUnreadableError(`cannot resolve kind dir: ${kindDir}`);
  }
  if (path.dirname(real) !== realKindDir) {
    throw new NotFoundError(`escape refused: ${kind}/${id}`);
  }

  // Step 6 — the candidate path itself must not be a symlink dirent
  // (redundant with step 5 in most cases, kept as its own explicit check).
  if (fs.lstatSync(candidate).isSymbolicLink()) {
    throw new NotFoundError(`symlink refused: ${kind}/${id}`);
  }

  // Step 7 — only now read.
  return fs.readFileSync(candidate, "utf-8");
}
