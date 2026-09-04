/**
 * Domain layer — pure `.append.md` file/ref extraction and cycle resolution
 * (Story A / REQ-20260903-S7b, SCHEMA-FROZEN-REQ-20260903-S7b.md §3.1).
 *
 * No fs, no process.env, no external I/O. Unit-testable without mocks.
 */
import type { AgentAppend, AppendRef, AppendRefKind, AppendRefResolution } from "@kuraka-control/contracts";

/** File name shape accepted by the reader (symlinks/README.md excluded upstream). */
export const APPEND_FILE_PATTERN = /^[A-Za-z0-9_-]+\.append\.md$/;

/**
 * Fixed alternative order (RETRO-REQ before REQ): a "RETRO-REQ-…" citation
 * must be captured whole before the bare "REQ-…" alternative could match
 * only its tail.
 */
export const REF_PATTERN = /\bRETRO-REQ-\d{8}[\w-]{0,64}|\bREQ-\d{8}[\w-]{0,64}|\bLL-\d{3}\b/g;

/** Cap on headings returned per file (§3.1). */
export const MAX_HEADINGS = 20;

/** Cap on the length of a single heading returned (F3): `MAX_HEADINGS` bounds
 *  how MANY headings come back, not how LONG one can be — an unbounded `##`
 *  line would otherwise return whole (amplification, not execution). */
export const MAX_HEADING_LENGTH = 200;

const RETRO_PREFIX = "RETRO-";
const APPEND_SUFFIX = ".append.md";

/** `"x.append.md"` → true; anything else (incl. `"README.md"`, `"x.md"`) → false. */
export function isAppendFile(name: string): boolean {
  return APPEND_FILE_PATTERN.test(name);
}

/** `"x.append.md"` → `"x"`. Caller guarantees `isAppendFile(name)` already held. */
export function agentFromFile(name: string): string {
  return name.slice(0, -APPEND_SUFFIX.length);
}

/** Lines matching `/^## (.+)$/`, group trimmed, in order, capped at MAX_HEADINGS.
 *  Splits on `\r?\n` (F6): a CRLF `.append.md` otherwise leaves a trailing
 *  `\r` on every line, so `/^## (.+)$/` never matches and headings silently
 *  come back `[]` while `extractRefs` (line-oriented but prefix-anchored,
 *  unaffected by a trailing `\r`) still finds refs on the same file. */
export function extractHeadings(text: string): string[] {
  const headings: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^## (.+)$/.exec(line);
    if (match !== null && match[1] !== undefined) headings.push(match[1].trim().slice(0, MAX_HEADING_LENGTH));
  }
  return headings.slice(0, MAX_HEADINGS);
}

/** Ref kind from the raw matched token (before "RETRO-" is stripped). */
function _kindOf(raw: string): AppendRefKind {
  if (raw.startsWith("LL-")) return "lesson";
  if (raw.startsWith(RETRO_PREFIX)) return "retro";
  return "req";
}

/**
 * Extracts every cycle/lesson reference in `text`, one pass, 1-based lines.
 * Dedupes by normalized ref (RETRO- prefix stripped): the FIRST appearance's
 * kind and line win (ENMIENDA-A1); `occurrences` accumulates over BOTH forms.
 * References inside fenced code blocks count — they are textual facts, not
 * filtered (freeze §1 D2). Result ordered by `first_line` asc.
 */
export function extractRefs(text: string): Omit<AppendRef, "resolution" | "cycle">[] {
  const byRef = new Map<string, { kind: AppendRefKind; first_line: number; occurrences: number }>();
  const lines = text.split(/\r?\n/); // F6: CRLF parity with extractHeadings

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const lineNo = i + 1;
    const matches = line.match(REF_PATTERN);
    if (matches === null) continue;

    for (const raw of matches) {
      const kind = _kindOf(raw);
      const ref = raw.startsWith(RETRO_PREFIX) ? raw.slice(RETRO_PREFIX.length) : raw;
      const existing = byRef.get(ref);
      if (existing === undefined) {
        byRef.set(ref, { kind, first_line: lineNo, occurrences: 1 });
      } else {
        existing.occurrences += 1;
      }
    }
  }

  return [...byRef.entries()]
    .map(([ref, v]) => ({ ref, kind: v.kind, first_line: v.first_line, occurrences: v.occurrences }))
    .sort((a, b) => a.first_line - b.first_line);
}

/**
 * Resolves one ref against the archived cycle dirnames of the vault store.
 * Total function, four states (freeze §1 D2): a lesson never resolves; a
 * dirname that equals the ref, or is prefixed by `ref + "-"`, is a hit.
 */
export function resolveRef(
  ref: string,
  kind: AppendRefKind,
  cycleDirs: string[],
): { resolution: AppendRefResolution; cycle: string | null } {
  if (kind === "lesson") return { resolution: "not_applicable", cycle: null };

  const hits = cycleDirs.filter((d) => d === ref || d.startsWith(`${ref}-`));
  if (hits.length === 1) return { resolution: "resolved", cycle: hits[0] ?? null };
  if (hits.length > 1) return { resolution: "ambiguous", cycle: null };
  return { resolution: "unresolved", cycle: null };
}

/** `agent` ascending (localeCompare), returns a new array. */
export function sortAppends(entries: AgentAppend[]): AgentAppend[] {
  return [...entries].sort((a, b) => a.agent.localeCompare(b.agent));
}
