/**
 * Project layer append (`.append.md`) projection — jade governance layer,
 * agent-adjustment procedence (Story A / REQ-20260903-S7b,
 * SCHEMA-FROZEN-REQ-20260903-S7b.md §2.1).
 *
 * Wire format for GET /api/projects/:name/agent-appends — a listing of
 * additive prompt fragments (`.claude/project/agents/<agent>.append.md`)
 * with the cycle references they cite, resolved against the vault store's
 * archived `cycles/`. Deliberately has NO `content` field (D-A2, I-A6):
 * the body travels only through the existing `/layer/file` endpoint.
 */
import { z } from "zod";

/** App-owned (D-A5). */
export const AppendRefKind = z.enum(["req", "retro", "lesson"]);
export type AppendRefKind = z.infer<typeof AppendRefKind>;

export const AppendRefResolution = z.enum(["resolved", "ambiguous", "unresolved", "not_applicable"]);
export type AppendRefResolution = z.infer<typeof AppendRefResolution>;

export const AppendRef = z.object({
  ref: z.string(), // normalized without "RETRO-" (external text, LL-008)
  kind: AppendRefKind, // that of the FIRST appearance by line (ENMIENDA-A1)
  first_line: z.number().int().min(1), // 1-based
  occurrences: z.number().int().min(1), // total across both forms
  resolution: AppendRefResolution,
  cycle: z.string().nullable(), // dirname under <store>/cycles; non-null ⇔ resolved
});
export type AppendRef = z.infer<typeof AppendRef>;

export const AgentAppend = z.object({
  agent: z.string(), // stem before ".append.md" (from the readdir)
  rel_path: z.string(), // "agents/<agent>.append.md" (POSIX; valid for /layer/file)
  size_bytes: z.number().int().nullable(), // null ⇔ !readable
  lines: z.number().int().nullable(), // null ⇔ !readable
  headings: z.array(z.string()), // "## " stripped, in order, cap MAX_HEADINGS = 20
  refs: z.array(AppendRef), // ordered by first_line asc
  framework_agent_exists: z.boolean(), // stat(<vault>/agents/<agent>.md).isFile()
  readable: z.boolean(),
});
export type AgentAppend = z.infer<typeof AgentAppend>;

export const AppendsState = z.enum(["ok", "no_agents_dir", "path_missing", "unverified"]);
export type AppendsState = z.infer<typeof AppendsState>;

export const ProjectAppendsResponse = z.object({
  name: z.string(),
  registered_path: z.string(), // = ProjectSummary.path (already public since S1)
  state: AppendsState,
  entries: z.array(AgentAppend), // ordered by agent asc (localeCompare)
  empty: z.boolean(), // ⇔ entries.length === 0
  truncated: z.boolean(), // MAX_APPEND_ENTRIES = 200 reached (+ stderr)
});
export type ProjectAppendsResponse = z.infer<typeof ProjectAppendsResponse>;
