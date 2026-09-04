/**
 * Unit tests for repositories/appendsReader.ts (Story A / REQ-20260903-S7b).
 *
 * Uses REAL temp dirs (node:fs/promises + os.tmpdir()) — no mocks except a
 * targeted spy on `fs.stat` for the relative-path guard (I-A4). All
 * fixtures are synthetic (I-A6): no live vault project names, dates, or
 * counts appear in any assertion.
 *
 * Covers SCHEMA-FROZEN-REQ-20260903-S7b.md §4.1 / I-A2..I-A5, I-A8: live /
 * dead / no-agents-dir registeredPath, a planted symlink, a file over the
 * read cap, README.md excluded, EACCES-shaped stat/readdir error → unverified
 * (ENMIENDA-A3), MAX_APPEND_ENTRIES truncation, framework_agent_exists,
 * listCycleDirNames.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { listAgentAppends, listCycleDirNames, MAX_APPEND_ENTRIES } from "./appendsReader.js";
import { MAX_READ_BYTES } from "./boundedRead.js";

let vaultRoot: string;
let registeredPath: string;

beforeEach(async () => {
  vaultRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appendsreader-vault-"));
  registeredPath = await fs.mkdtemp(path.join(os.tmpdir(), "kuraka-appendsreader-proj-"));
});

afterEach(async () => {
  await fs.rm(vaultRoot, { recursive: true, force: true });
  await fs.rm(registeredPath, { recursive: true, force: true });
});

/** Writes a UTF-8 file, creating parent dirs as needed. */
async function _write(absPath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, content, "utf-8");
}

// ---------------------------------------------------------------------------
// listAgentAppends — relative path guard (I-A4)
// ---------------------------------------------------------------------------

describe("listAgentAppends — relative path guard", () => {
  it("should return unverified and never touch fs.stat for a relative path", async () => {
    const spy = vi.spyOn(fs, "stat");

    const result = await listAgentAppends("relative/does-not-matter", vaultRoot);

    expect(result).toEqual({ state: "unverified", entries: [], truncated: false });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("should call fs.stat for an absolute registered path (positive twin of the guard above)", async () => {
    const spy = vi.spyOn(fs, "stat");

    await listAgentAppends(registeredPath, vaultRoot);

    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// listAgentAppends — path_missing vs unverified (ENMIENDA-A3)
// ---------------------------------------------------------------------------

describe("listAgentAppends — dead path", () => {
  it("should return path_missing when the registered path does not exist (ENOENT)", async () => {
    const result = await listAgentAppends(path.join(registeredPath, "ghost"), vaultRoot);
    expect(result).toEqual({ state: "path_missing", entries: [], truncated: false });
  });
});

describe("listAgentAppends — permission error on stat (ENMIENDA-A3)", () => {
  it("should return unverified, NOT path_missing, on a non-ENOENT/ENOTDIR stat failure", async () => {
    const spy = vi.spyOn(fs, "stat").mockRejectedValueOnce(
      Object.assign(new Error("permission denied"), { code: "EACCES" }),
    );

    const result = await listAgentAppends(registeredPath, vaultRoot);

    expect(result).toEqual({ state: "unverified", entries: [], truncated: false });
    spy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// listAgentAppends — no_agents_dir vs unverified
// ---------------------------------------------------------------------------

describe("listAgentAppends — no agents dir", () => {
  it("should return no_agents_dir when .claude/project/agents is absent", async () => {
    const result = await listAgentAppends(registeredPath, vaultRoot);
    expect(result).toEqual({ state: "no_agents_dir", entries: [], truncated: false });
  });

  it("should return unverified on a non-ENOENT/ENOTDIR readdir failure", async () => {
    await fs.mkdir(path.join(registeredPath, ".claude", "project", "agents"), { recursive: true });
    const spy = vi.spyOn(fs, "readdir").mockRejectedValueOnce(
      Object.assign(new Error("permission denied"), { code: "EACCES" }),
    );

    const result = await listAgentAppends(registeredPath, vaultRoot);

    expect(result.state).toBe("unverified");
    spy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// listAgentAppends — MECANISMO: live dir with a mix of files (I-A2, I-A8, AC4)
// ---------------------------------------------------------------------------

describe("listAgentAppends — live dir, mixed files", () => {
  it("should list only *.append.md regular files, excluding README.md and a symlink", async () => {
    const agentsDir = path.join(registeredPath, ".claude", "project", "agents");
    await _write(path.join(agentsDir, "final-auditor.append.md"), "## Section\nREQ-20990101\n");
    await _write(path.join(agentsDir, "README.md"), "not an append file");
    await fs.symlink(
      path.join(agentsDir, "final-auditor.append.md"),
      path.join(agentsDir, "linked.append.md"),
    );
    await fs.mkdir(path.join(vaultRoot, "agents"), { recursive: true });
    await _write(path.join(vaultRoot, "agents", "final-auditor.md"), "framework body");

    const result = await listAgentAppends(registeredPath, vaultRoot);

    expect(result.state).toBe("ok");
    expect(result.truncated).toBe(false);
    expect(result.entries).toHaveLength(1);
    const [entry] = result.entries;
    expect(entry).toMatchObject({
      agent: "final-auditor",
      rel_path: "agents/final-auditor.append.md",
      readable: true,
      framework_agent_exists: true,
      headings: ["Section"],
    });
    expect(entry?.refs).toEqual([
      { ref: "REQ-20990101", kind: "req", first_line: 2, occurrences: 1 },
    ]);
  });

  it("should set framework_agent_exists:false when the vault has no matching baseline", async () => {
    const agentsDir = path.join(registeredPath, ".claude", "project", "agents");
    await _write(path.join(agentsDir, "custom-agent.append.md"), "body\n");
    // vaultRoot/agents/ deliberately absent

    const result = await listAgentAppends(registeredPath, vaultRoot);

    expect(result.entries[0]?.framework_agent_exists).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// listAgentAppends — per-element fault tolerance (I-A8)
// ---------------------------------------------------------------------------

describe("listAgentAppends — an unreadable file does not tank the list", () => {
  it("should mark an over-cap file readable:false while siblings still serve", async () => {
    const agentsDir = path.join(registeredPath, ".claude", "project", "agents");
    await _write(path.join(agentsDir, "a-good.append.md"), "fine\n");
    await _write(path.join(agentsDir, "b-huge.append.md"), "x".repeat(MAX_READ_BYTES + 1));
    await _write(path.join(agentsDir, "c-good.append.md"), "fine too\n");

    const result = await listAgentAppends(registeredPath, vaultRoot);

    expect(result.entries).toHaveLength(3);
    const byAgent = new Map(result.entries.map((e) => [e.agent, e]));
    expect(byAgent.get("a-good")?.readable).toBe(true);
    expect(byAgent.get("c-good")?.readable).toBe(true);
    const huge = byAgent.get("b-huge");
    expect(huge).toMatchObject({ readable: false, size_bytes: null, lines: null, headings: [], refs: [] });
  });
});

// ---------------------------------------------------------------------------
// listAgentAppends — MAX_APPEND_ENTRIES truncation
// ---------------------------------------------------------------------------

describe("listAgentAppends — entry cap", () => {
  it("should truncate at MAX_APPEND_ENTRIES and report truncated:true", async () => {
    const agentsDir = path.join(registeredPath, ".claude", "project", "agents");
    const names = Array.from({ length: MAX_APPEND_ENTRIES + 3 }, (_, i) => `agent-${String(i).padStart(4, "0")}`);
    await Promise.all(names.map((n) => _write(path.join(agentsDir, `${n}.append.md`), "x\n")));

    const result = await listAgentAppends(registeredPath, vaultRoot);

    expect(result.entries).toHaveLength(MAX_APPEND_ENTRIES);
    expect(result.truncated).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// listCycleDirNames
// ---------------------------------------------------------------------------

describe("listCycleDirNames", () => {
  it("should return [] when cycles/ is absent", async () => {
    expect(await listCycleDirNames(registeredPath)).toEqual([]);
  });

  it("should return only directory names under cycles/", async () => {
    await fs.mkdir(path.join(registeredPath, "cycles", "REQ-20990101"), { recursive: true });
    await _write(path.join(registeredPath, "cycles", "not-a-dir.txt"), "stray file");

    expect(await listCycleDirNames(registeredPath)).toEqual(["REQ-20990101"]);
  });
});
