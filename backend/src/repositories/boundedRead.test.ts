/**
 * Unit tests for the ONE bounded reader (SEC-3, REQ-20260901-S7-B).
 *
 * Real temp dirs (node:fs/promises + node:os), no mocks except the spy used
 * to prove `readFile` is never invoked over the cap (I-B2). Mirrors the
 * mkdtemp/rm pattern of triageReader.test.ts / cyclesReader.test.ts.
 *
 * SCHEMA-FROZEN-REQ-20260901-S7.md §10 — 9 cases.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  MAX_READ_BYTES,
  FileTooLargeError,
  NotRegularFileError,
  readBufferBounded,
  readTextBounded,
  readTextBoundedSync,
} from "./boundedRead.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), "kuraka-boundedread-test-"));
});

afterEach(async () => {
  await fsp.rm(tempDir, { recursive: true, force: true });
});

describe("readBufferBounded / readTextBounded (async)", () => {
  it("should read a small file's content as buffer and text", async () => {
    const filePath = path.join(tempDir, "small.txt");
    await fsp.writeFile(filePath, "hola mundo", "utf8");

    const buf = await readBufferBounded(filePath);
    const text = await readTextBounded(filePath);

    expect(buf.toString("utf8")).toBe("hola mundo");
    expect(text).toBe("hola mundo");
  });

  it("should allow a file exactly at MAX_READ_BYTES", async () => {
    const filePath = path.join(tempDir, "exact.bin");
    await fsp.writeFile(filePath, Buffer.alloc(MAX_READ_BYTES, "a"));

    const buf = await readBufferBounded(filePath);

    expect(buf.length).toBe(MAX_READ_BYTES);
  });

  it("should call readFile exactly once for a file under the cap (positive control for the spy below)", async () => {
    const filePath = path.join(tempDir, "small-spied.txt");
    await fsp.writeFile(filePath, "hola mundo", "utf8");
    const spy = vi.spyOn(fsp, "readFile");

    await readBufferBounded(filePath);
    expect(spy).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });

  it("should throw FileTooLargeError and never call readFile when size > MAX_READ_BYTES", async () => {
    const filePath = path.join(tempDir, "big.bin");
    await fsp.writeFile(filePath, Buffer.alloc(MAX_READ_BYTES + 1, "a"));
    const spy = vi.spyOn(fsp, "readFile");
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    await expect(readBufferBounded(filePath)).rejects.toThrow(FileTooLargeError);
    expect(spy).not.toHaveBeenCalled();
    expect(stderrSpy).toHaveBeenCalledWith(
      expect.stringContaining(`(${MAX_READ_BYTES + 1} B > ${MAX_READ_BYTES} B)`),
    );

    spy.mockRestore();
    stderrSpy.mockRestore();
  });

  it("should rethrow ENOENT with its code intact for a missing file", async () => {
    const filePath = path.join(tempDir, "missing.txt");

    await expect(readBufferBounded(filePath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("should throw NotRegularFileError for a directory", async () => {
    const dirPath = path.join(tempDir, "adir");
    await fsp.mkdir(dirPath);

    await expect(readBufferBounded(dirPath)).rejects.toThrow(NotRegularFileError);
  });

  it("should throw NotRegularFileError for a FIFO in under 1s (skip on non-POSIX)", async () => {
    if (process.platform === "win32") return;
    const { execFileSync } = await import("node:child_process");
    const fifoPath = path.join(tempDir, "afifo");
    try {
      execFileSync("mkfifo", [fifoPath]);
    } catch {
      return; // mkfifo unavailable in this environment — skip
    }

    const start = Date.now();
    await expect(readBufferBounded(fifoPath)).rejects.toThrow(NotRegularFileError);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("should round-trip UTF-8 content with multibyte characters", async () => {
    const filePath = path.join(tempDir, "utf8.txt");
    const content = "café ñandú 日本語";
    await fsp.writeFile(filePath, content, "utf8");

    const text = await readTextBounded(filePath);

    expect(text).toBe(content);
  });
});

describe("readTextBoundedSync", () => {
  it("should read a small file synchronously", () => {
    const filePath = path.join(tempDir, "sync-small.txt");
    fs.writeFileSync(filePath, "sync content", "utf8");

    const text = readTextBoundedSync(filePath);

    expect(text).toBe("sync content");
  });

  it("should call readFileSync exactly once for a file under the cap (positive control for the spy below)", () => {
    const filePath = path.join(tempDir, "sync-small-spied.txt");
    fs.writeFileSync(filePath, "sync content", "utf8");
    const spy = vi.spyOn(fs, "readFileSync");

    readTextBoundedSync(filePath);
    expect(spy).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });

  it("should throw FileTooLargeError and never call readFileSync when size > MAX_READ_BYTES", () => {
    const filePath = path.join(tempDir, "sync-big.bin");
    fs.writeFileSync(filePath, Buffer.alloc(MAX_READ_BYTES + 1, "a"));
    const spy = vi.spyOn(fs, "readFileSync");
    const stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

    expect(() => readTextBoundedSync(filePath)).toThrow(FileTooLargeError);
    expect(spy).not.toHaveBeenCalled();

    spy.mockRestore();
    stderrSpy.mockRestore();
  });
});
