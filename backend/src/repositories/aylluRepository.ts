/**
 * Ayllu repository — the ONLY file in this feature that touches `fs`
 * (freeze section 4), for everything except the actual file READ, which
 * goes through `readTextBoundedSync` (SEC-3, `boundedRead.ts`). `node:fs`
 * is imported as a namespace/default object here too (F-2, PINNED,
 * `boundedRead.ts:23`): a named import (`import { readFileSync }`) would
 * make `vi.spyOn(fs, "readFileSync")` silently fail to intercept in tests —
 * this file's own `fs` calls (`statSync`/`readdirSync`/`realpathSync`/
 * `lstatSync`) follow the same default-import convention for consistency.
 *
 * Every export takes `vaultRoot: string` explicitly — no function here
 * reads `process.env`/`env.vaultRoot` (AC 1, D5).
 */
import fs from "node:fs";
import path from "node:path";
import { AGENT_KEY_PATTERN, AylluDocKind } from "@kuraka-control/contracts";
import { readTextBoundedSync } from "./boundedRead.js";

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
    console.error(`vault root not found: ${vaultRoot}`);
    throw new VaultUnreadableError("vault root not readable");
  }
  if (!stat.isDirectory()) {
    console.error(`vault root is not a directory: ${vaultRoot}`);
    throw new VaultUnreadableError("vault root not readable");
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
    console.error(`cannot read directory: ${dir}`);
    throw new VaultUnreadableError("cannot read directory");
  }
  return entries
    .filter((d) => !d.isSymbolicLink() && d.isFile() && d.name.endsWith(".md"))
    .map((d) => path.basename(d.name, ".md"))
    .sort();
}

function readRawFile(filePath: string): string {
  return readTextBoundedSync(filePath);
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
    return readTextBoundedSync(path.join(vaultRoot, "SUITE-VERSION")).trim();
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
    console.error(`cannot resolve: ${candidate}`);
    throw new VaultUnreadableError("cannot resolve document path");
  }

  // Step 5 — parent equality against the REAL kind directory (catches `..`
  // escapes past the regex AND a symlinked `.md` whose real target lives
  // outside the kind directory). Never distinguishable from "missing" — both
  // this and step 6 throw the exact same NotFoundError message as step 4
  // (FIX 2 / invariant I-2): a caller must not be able to tell "missing"
  // apart from "exists but refused" from the message alone.
  let realKindDir: string;
  try {
    realKindDir = fs.realpathSync(path.join(vaultRoot, kindDir));
  } catch {
    console.error(`cannot resolve kind dir: ${kindDir}`);
    throw new VaultUnreadableError("cannot resolve kind directory");
  }
  if (path.dirname(real) !== realKindDir) {
    console.error(`escape refused: ${kind}/${id}`);
    throw new NotFoundError(`not found: ${kind}/${id}`);
  }

  // Step 6 — the candidate path itself must not be a symlink dirent
  // (redundant with step 5 in most cases, kept as its own explicit check).
  if (fs.lstatSync(candidate).isSymbolicLink()) {
    console.error(`symlink refused: ${kind}/${id}`);
    throw new NotFoundError(`not found: ${kind}/${id}`);
  }

  // Step 7 — only now read.
  return readTextBoundedSync(candidate);
}
