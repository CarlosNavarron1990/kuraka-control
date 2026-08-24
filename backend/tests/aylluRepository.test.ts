/**
 * `aylluRepository` — listing (AC 2) + the containment battery (AC 15-16).
 *
 * `node:fs` is imported as a namespace/default object (F-2, matching the
 * repository's own import shape) so `vi.spyOn(fs, "readFileSync")`
 * actually intercepts calls made from `aylluRepository.ts` — both modules
 * reference the SAME builtin module object. Every fixture vault is a
 * disposable `fs.mkdtempSync` tree, realpath-resolved before use (macOS
 * aliases `/tmp` to `/private/tmp`, which would otherwise mis-compare the
 * parent-equality check in `readDoc`). Never the real vault.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AylluDocKind } from "@kuraka-control/contracts";
import {
  BadRequestError,
  NotFoundError,
  VaultUnreadableError,
  checkVaultRoot,
  listAgentIds,
  readDoc,
} from "../src/repositories/aylluRepository.js";

function mkVault(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ayllu-repo-"));
  return fs.realpathSync(dir);
}

describe("aylluRepository — listing (AC 2)", () => {
  let vaultRoot: string;

  beforeEach(() => {
    vaultRoot = mkVault();
    fs.mkdirSync(path.join(vaultRoot, "agents"), { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });

  it("S2.1 — excludes a symlink dirent from the listing, no error", () => {
    fs.writeFileSync(path.join(vaultRoot, "agents", "real-agent.md"), "---\nname: real-agent\n---\nbody");
    const outsideTarget = path.join(vaultRoot, "outside-target.md");
    fs.writeFileSync(outsideTarget, "not a vault node");
    fs.symlinkSync(outsideTarget, path.join(vaultRoot, "agents", "symlinked-agent.md"));

    const ids = listAgentIds(vaultRoot);

    expect(ids).toEqual(["real-agent"]);
  });

  it("S2.2 — only .md files listed; id is the basename without extension", () => {
    fs.writeFileSync(path.join(vaultRoot, "agents", "real-agent.md"), "---\nname: real-agent\n---\nbody");
    fs.writeFileSync(path.join(vaultRoot, "agents", "ignored.txt"), "not markdown");
    fs.writeFileSync(path.join(vaultRoot, "agents", ".DS_Store"), "");

    const ids = listAgentIds(vaultRoot);

    expect(ids).toEqual(["real-agent"]);
  });

  it("a missing kind directory yields an empty list, not a throw", () => {
    fs.rmSync(path.join(vaultRoot, "agents"), { recursive: true, force: true });

    expect(listAgentIds(vaultRoot)).toEqual([]);
  });
});

describe("checkVaultRoot", () => {
  it("throws VaultUnreadableError when the vault root does not exist", () => {
    const missing = path.join(os.tmpdir(), `ayllu-missing-${Date.now()}`);

    expect(() => checkVaultRoot(missing)).toThrow(VaultUnreadableError);
  });

  it("throws VaultUnreadableError when the vault root is not a directory", () => {
    const vaultRoot = mkVault();
    const filePath = path.join(vaultRoot, "not-a-dir");
    fs.writeFileSync(filePath, "x");

    expect(() => checkVaultRoot(filePath)).toThrow(VaultUnreadableError);

    fs.rmSync(vaultRoot, { recursive: true, force: true });
  });
});

describe("readDoc — containment battery (AC 15-16)", () => {
  let vaultRoot: string;
  let outsideDir: string;

  beforeAll(() => {
    vaultRoot = mkVault();
    outsideDir = mkVault();

    for (const dir of ["agents", "skills", "commands"]) {
      fs.mkdirSync(path.join(vaultRoot, dir), { recursive: true });
    }

    fs.writeFileSync(path.join(vaultRoot, "agents", "happy-agent.md"), "agent content");
    fs.writeFileSync(path.join(vaultRoot, "skills", "happy-skill.md"), "skill content");
    fs.writeFileSync(path.join(vaultRoot, "commands", "happy-command.md"), "command content");

    // S2.33 — symlink target OUTSIDE the fixture vault tree.
    const outsideFile = path.join(outsideDir, "outside.md");
    fs.writeFileSync(outsideFile, "outside content");
    fs.symlinkSync(outsideFile, path.join(vaultRoot, "agents", "escape-symlink.md"));

    // S2.34 — symlink target inside the vault but under a DIFFERENT kind dir.
    fs.symlinkSync(
      path.join(vaultRoot, "skills", "happy-skill.md"),
      path.join(vaultRoot, "agents", "cross-kind-symlink.md"),
    );

    // S2.35 — candidate itself is a symlink; target is another file in the SAME kind dir.
    fs.symlinkSync(
      path.join(vaultRoot, "agents", "happy-agent.md"),
      path.join(vaultRoot, "agents", "same-dir-symlink.md"),
    );
  });

  afterAll(() => {
    fs.rmSync(vaultRoot, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const refusalVectors: Array<{
    name: string;
    kind: AylluDocKind;
    id: string;
    expectedError: typeof BadRequestError | typeof NotFoundError;
  }> = [
    { name: "S2.24 — bare ..", kind: "agent", id: "..", expectedError: BadRequestError },
    { name: "S2.25 — traversal + suffix", kind: "agent", id: "../api-contract", expectedError: BadRequestError },
    { name: "S2.26 — absolute path shaped", kind: "agent", id: "/etc/passwd", expectedError: BadRequestError },
    { name: "S2.27 — NUL byte", kind: "agent", id: "foo\x00bar", expectedError: BadRequestError },
    { name: "S2.28 — Windows drive-letter shaped", kind: "agent", id: "C:", expectedError: BadRequestError },
    { name: "S2.29 — URL-encoded traversal (post-decode)", kind: "agent", id: "../", expectedError: BadRequestError },
    { name: "S2.30 — nested path id", kind: "agent", id: "agent/nested", expectedError: BadRequestError },
    { name: "S2.31 — unknown :kind", kind: "bogus" as AylluDocKind, id: "happy-agent", expectedError: BadRequestError },
    { name: "S2.32 — valid shape, nonexistent id", kind: "agent", id: "does-not-exist", expectedError: NotFoundError },
    { name: "S2.33 — symlink escapes the vault", kind: "agent", id: "escape-symlink", expectedError: NotFoundError },
    { name: "S2.34 — symlink crosses into another kind dir", kind: "agent", id: "cross-kind-symlink", expectedError: NotFoundError },
    { name: "S2.35 — candidate path itself is a symlink", kind: "agent", id: "same-dir-symlink", expectedError: NotFoundError },
  ];

  it.each(refusalVectors)("$name — refused, nothing read from disk", ({ kind, id, expectedError }) => {
    const spy = vi.spyOn(fs, "readFileSync");

    expect(() => readDoc(vaultRoot, kind, id)).toThrow(expectedError);
    expect(spy).not.toHaveBeenCalled();
  });

  it("S2.36 — happy path per kind: exact bytes, readFileSync called exactly once (positive control)", () => {
    const cases: Array<{ kind: AylluDocKind; id: string; expected: string }> = [
      { kind: "agent", id: "happy-agent", expected: "agent content" },
      { kind: "skill", id: "happy-skill", expected: "skill content" },
      { kind: "command", id: "happy-command", expected: "command content" },
    ];

    for (const { kind, id, expected } of cases) {
      const spy = vi.spyOn(fs, "readFileSync");

      const raw = readDoc(vaultRoot, kind, id);

      expect(raw).toBe(expected);
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockRestore();
    }
  });
});
