/**
 * Repository — the ONE bounded reader for every `readFile` in the backend
 * (SEC-3, REQ-20260901-S7-B / SCHEMA-FROZEN-REQ-20260901-S7.md §3).
 *
 * `stat` always precedes the read: a non-regular file (dir/FIFO/socket/device)
 * throws `NotRegularFileError` before any read is attempted (a planted FIFO
 * would otherwise block the whole process — ENMIENDA-4), and a file whose
 * size exceeds `MAX_READ_BYTES` throws `FileTooLargeError` — `readFile` is
 * NEVER called in that case (I-B2). Never truncates (I-B3): the buffer is
 * always returned whole, with no partial-read windowing of any kind.
 *
 * ENOENT/EACCES/EISDIR (any `stat` failure other than "not a regular file")
 * propagate as-is — this helper does not swallow them (AC3); each caller
 * keeps its own existing degradation.
 *
 * stderr for the too-large case is written HERE, in exactly one place — never
 * repeated by callers (freeze §3). The not-a-regular-file case logs the same
 * way, from inside `NotRegularFileError`'s own constructor — the absolute
 * path never enters either error's `message` (no leak into an HTTP 500 body
 * that echoes `err.message`, F4).
 *
 * `readTextBoundedSync` uses the DEFAULT `node:fs` import (not a named
 * import) — pin F-2 (`aylluRepository.ts:3-6`): a named import would make
 * `vi.spyOn(fs, "readFileSync")` silently fail to intercept in tests.
 */
import fs from "node:fs";
import fsp from "node:fs/promises";

/** 1 MiB — the single size cap for every backend file read. */
export const MAX_READ_BYTES = 1_048_576;

export class FileTooLargeError extends Error {
  readonly size_bytes: number;
  readonly max_bytes: number;

  constructor(absPath: string, size_bytes: number, max_bytes: number) {
    super(`file too large (${size_bytes} B > ${max_bytes} B)`);
    this.name = "FileTooLargeError";
    this.size_bytes = size_bytes;
    this.max_bytes = max_bytes;
  }
}

/** `stat.isFile() === false` (dir, FIFO, socket, device). */
export class NotRegularFileError extends Error {
  readonly code = "ENOTREGULAR";

  constructor(absPath: string) {
    super("not a regular file");
    this.name = "NotRegularFileError";
    notRegularFileStderr(absPath);
  }
}

function tooLargeStderr(absPath: string, size: number): void {
  process.stderr.write(
    `[boundedRead] too large: ${absPath} (${size} B > ${MAX_READ_BYTES} B)\n`,
  );
}

function notRegularFileStderr(absPath: string): void {
  process.stderr.write(`[boundedRead] not a regular file: ${absPath}\n`);
}

/**
 * Primitive: `stat` → not-a-regular-file ⇒ throw → over cap ⇒ stderr + throw
 * (never calls `readFile`) → read. `layerReader.ts` needs the raw `Buffer`
 * (it samples the first bytes for a NUL check — BYTES, not chars) — that is
 * why this primitive exists instead of only a string variant (ENMIENDA-3).
 */
export async function readBufferBounded(absPath: string): Promise<Buffer> {
  const stat = await fsp.stat(absPath);
  if (!stat.isFile()) {
    throw new NotRegularFileError(absPath);
  }
  if (stat.size > MAX_READ_BYTES) {
    tooLargeStderr(absPath, stat.size);
    throw new FileTooLargeError(absPath, stat.size, MAX_READ_BYTES);
  }
  return fsp.readFile(absPath);
}

export async function readTextBounded(absPath: string): Promise<string> {
  const buf = await readBufferBounded(absPath);
  return buf.toString("utf8");
}

export function readTextBoundedSync(absPath: string): string {
  const stat = fs.statSync(absPath);
  if (!stat.isFile()) {
    throw new NotRegularFileError(absPath);
  }
  if (stat.size > MAX_READ_BYTES) {
    tooLargeStderr(absPath, stat.size);
    throw new FileTooLargeError(absPath, stat.size, MAX_READ_BYTES);
  }
  return fs.readFileSync(absPath, "utf8");
}
