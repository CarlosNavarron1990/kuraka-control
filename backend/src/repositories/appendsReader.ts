/**
 * Repository — reads `<registeredPath>/.claude/project/agents/*.append.md`
 * (Story A / REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §4.1).
 *
 * `listAgentAppends` walks the PROJECT'S OWN filesystem location
 * (`ProjectSummary.path`, called `registeredPath` here — untrusted-shape
 * data, never `:name`), guarded exactly like `registryPathProbe.ts`
 * (relative-path refusal, ENOENT/ENOTDIR vs any-other-error). Refs are
 * extracted but left UNRESOLVED (D-A2): resolving them against archived
 * cycle names needs the VAULT STORE directory (`findProjectDirByName`),
 * a different root entirely — that composition happens in the service.
 *
 * Read-only: no writeFile/mkdir/rm/spawn anywhere in this file (I-A3).
 */
import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import type { AppendRef, AppendsState } from "@kuraka-control/contracts";
import { readTextBounded } from "./boundedRead.js";
import { countLines } from "../domain/overrides.js";
import { agentFromFile, extractHeadings, extractRefs, isAppendFile } from "../domain/appends.js";
import { LAYER_ROOT_REL } from "./layerReader.js";

/** Cap on `.append.md` files walked per project (freeze §4.1). */
export const MAX_APPEND_ENTRIES = 200;

export interface AppendFileEntry {
  agent: string;
  rel_path: string;
  size_bytes: number | null;
  lines: number | null;
  headings: string[];
  refs: Omit<AppendRef, "resolution" | "cycle">[];
  framework_agent_exists: boolean;
  readable: boolean;
}

export interface ListAppendsResult {
  state: AppendsState;
  entries: AppendFileEntry[];
  truncated: boolean;
}

function _stderr(msg: string): void {
  process.stderr.write(`[appendsReader] ${msg}\n`);
}

/** stat one `.append.md` file → its AppendFileEntry. A read failure degrades
 *  to `readable:false` (I-A8) rather than throwing — siblings still serve. */
async function _readOneAppend(dir: string, name: string, vaultRoot: string): Promise<AppendFileEntry> {
  const agent = agentFromFile(name);
  const rel_path = `agents/${name}`;

  let size_bytes: number | null = null;
  let lines: number | null = null;
  let headings: string[] = [];
  let refs: Omit<AppendRef, "resolution" | "cycle">[] = [];
  let readable = true;

  try {
    const text = await readTextBounded(path.join(dir, name));
    size_bytes = Buffer.byteLength(text, "utf8");
    lines = countLines(text);
    headings = extractHeadings(text);
    refs = extractRefs(text);
  } catch (err) {
    readable = false;
    _stderr(`unreadable: ${path.join(dir, name)}: ${err instanceof Error ? err.message : String(err)}`);
  }

  let framework_agent_exists = false;
  try {
    framework_agent_exists = (await fs.stat(path.join(vaultRoot, "agents", `${agent}.md`))).isFile();
  } catch {
    framework_agent_exists = false;
  }

  return { agent, rel_path, size_bytes, lines, headings, refs, framework_agent_exists, readable };
}

/**
 * Lists every `.append.md` under `<registeredPath>/.claude/project/agents/`.
 * Never throws — every fault (relative path, missing project dir, missing
 * agents dir, per-file read error) degrades to a typed state/row.
 */
export async function listAgentAppends(
  registeredPath: string,
  vaultRoot: string,
): Promise<ListAppendsResult> {
  if (!path.isAbsolute(registeredPath)) {
    _stderr(`refusing relative path: ${registeredPath}`);
    return { state: "unverified", entries: [], truncated: false };
  }

  try {
    await fs.stat(registeredPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      return { state: "path_missing", entries: [], truncated: false };
    }
    // ENMIENDA-A3: any other stat failure (e.g. EACCES) is NOT "does not exist".
    _stderr(`stat failed for ${registeredPath}: ${err instanceof Error ? err.message : String(err)}`);
    return { state: "unverified", entries: [], truncated: false };
  }

  const dir = path.join(registeredPath, LAYER_ROOT_REL, "agents");
  let dirents: Dirent[];
  try {
    dirents = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      return { state: "no_agents_dir", entries: [], truncated: false };
    }
    _stderr(`readdir failed for ${dir}: ${err instanceof Error ? err.message : String(err)}`);
    return { state: "unverified", entries: [], truncated: false };
  }

  // Symlinked dirents report neither isFile() nor isDirectory() — excluded
  // automatically (layerReader.ts / projectRegistry.ts trap); README.md and
  // other non-append files fail isAppendFile and are excluded too (I-A2).
  const names = dirents
    .filter((d) => d.isFile() && isAppendFile(d.name))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  let truncated = false;
  let bounded = names;
  if (names.length > MAX_APPEND_ENTRIES) {
    truncated = true;
    bounded = names.slice(0, MAX_APPEND_ENTRIES);
    _stderr(`entry cap (${MAX_APPEND_ENTRIES}) reached under ${dir}`);
  }

  const entries = await Promise.all(bounded.map((name) => _readOneAppend(dir, name, vaultRoot)));
  return { state: "ok", entries, truncated };
}

/** Dirnames under `<projectDir>/cycles/` — the archived-cycle universe a ref
 *  resolves against. Absent/unreadable `cycles/` degrades to `[]` (every ref
 *  then resolves `unresolved`), never throws. */
export async function listCycleDirNames(projectDir: string): Promise<string[]> {
  try {
    const dirents = await fs.readdir(path.join(projectDir, "cycles"), { withFileTypes: true });
    return dirents.filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }
}
