/**
 * Domain layer — pure archived-cycle curation (Story A / REQ-20260831-S6).
 *
 * No fs, no process.env, no external I/O. Unit-testable without mocks.
 * Implements the FROZEN curation mapping from SCHEMA-FROZEN-REQ-20260831-S6.md §2.
 *
 * Pattern: mirrors `curateProjectConfig` (projectConfig.ts) — campo a campo,
 * NEVER `.parse()` the raw yaml/JSON. `isRecord` is the mandatory guard before
 * any field access on parser output (the parser can throw, return null, or
 * return a bare string — see §2's three failure modes).
 *
 * I-6 (a corrupt cycle degrades ONLY that cycle) is guaranteed one layer down,
 * in the repository (`cyclesReader.ts`): every read there already collapses
 * to null/[] rather than throwing, so every `RawCycleBundle` this file
 * receives is safe to curate — a bundle is never dropped here.
 */
import type { Cycle, CycleRun, CycleTelemetry } from "@kuraka-control/contracts";

/** Raw (uncurated) per-cycle bundle produced by `cyclesReader.readRawCycles`.
 *  Defined here (not in the repository) so this pure layer never imports a
 *  fs-touching module — repository → domain is the only allowed direction. */
export interface RawCycleBundle {
  /** Cycle dirname from readdir — the ONLY source for `Cycle.req` (never meta.yaml's own `req`). */
  req: string;
  /** `yaml.parse(meta.yaml)` result, or null on any read/parse failure. */
  metaRaw: unknown;
  /** Full RETRO-*.md body, or null when absent/unreadable. */
  retro: string | null;
  /** `JSON.parse(*-telemetry.json)` result, or null on any read/parse failure. */
  telemetryRaw: unknown;
}

/** Guard REQUIRED before any field access on parser output — a yaml/JSON
 *  parse can legally return `null`, an array, or a bare primitive. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Curated subset of meta.yaml fields (excludes `has_telemetry` — ENMIENDA-3
 *  derives that flag from `telemetry`, it is NEVER read from meta.yaml). */
export interface CuratedMeta {
  archived_at: string | null;
  verdict: string;
  branch: string | null;
  suite_version: string | null;
}

/**
 * Curates a raw `yaml.parse(meta.yaml)` result. Non-record input (null from
 * an empty file, a bare string from flat prose, or already-null from a
 * caught YAMLParseError) yields the all-defaults record — the cycle survives
 * with degraded fields (I-6), it is never dropped.
 */
export function curateMeta(raw: unknown): CuratedMeta {
  if (!isRecord(raw)) {
    return { archived_at: null, verdict: "", branch: null, suite_version: null };
  }

  const archived_at = typeof raw["archived_at"] === "string" ? raw["archived_at"] : null;
  const verdict = typeof raw["verdict"] === "string" ? raw["verdict"] : "";
  const branch = typeof raw["branch"] === "string" ? raw["branch"] : null;

  const rawSuiteVersion = raw["suite_version"];
  const suite_version =
    typeof rawSuiteVersion === "string"
      ? rawSuiteVersion
      : typeof rawSuiteVersion === "number"
        ? String(rawSuiteVersion) // coerce: semver can arrive numeric from the yaml (e.g. 1.1)
        : null;

  return { archived_at, verdict, branch, suite_version };
}

/** Coerces a finite number to its string form; passes through a non-empty
 *  string; anything else (object, boolean, empty string, NaN) → null.
 *  [ENMIENDA-1] — `phase` ALWAYS travels as a string post-curation. */
function coerceNonEmptyString(value: unknown): string | null {
  if (typeof value === "string") return value !== "" ? value : null;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

/**
 * Curates one raw telemetry run. [ENMIENDA-1]: `phase` numeric → `String(phase)`
 * (`5.5` → `"5.5"`); `agent` stays string-only (no coercion — 0 non-string
 * instances observed). A run is dropped SOLELY when, after coercion, `phase`
 * or `agent` is not a non-empty string, or the run itself is not an object.
 * Unknown extra keys (≈180 distinct at run level) are simply not copied.
 */
export function curateRun(raw: unknown): CycleRun | null {
  if (!isRecord(raw)) return null;

  const phase = coerceNonEmptyString(raw["phase"]);
  const agent = typeof raw["agent"] === "string" && raw["agent"] !== "" ? raw["agent"] : null;
  if (phase === null || agent === null) return null;

  const run: CycleRun = { phase, agent };
  if (typeof raw["total_tokens"] === "number") run.total_tokens = raw["total_tokens"];
  if (typeof raw["tool_uses"] === "number") run.tool_uses = raw["tool_uses"];
  if (typeof raw["duration_ms"] === "number") run.duration_ms = raw["duration_ms"];
  if (typeof raw["budget_ok"] === "boolean") run.budget_ok = raw["budget_ok"];
  if (typeof raw["produced"] === "string") run.produced = raw["produced"];
  if (typeof raw["mode"] === "string") run.mode = raw["mode"];
  if (typeof raw["status"] === "string") run.status = raw["status"];
  return run;
}

/**
 * Curates a raw `JSON.parse(*-telemetry.json)` result into a CycleTelemetry,
 * or null when the file was absent/unreadable/invalid JSON (telemetryRaw
 * already null) or parses to a non-record (string/number/array — I-5).
 *
 * [ENMIENDA-2]: `runs` absent or not an array → `[]`, the telemetry record
 * itself stays NON-null (the file exists and is a record — the 4 live
 * alternate-shape telemetries, e.g. `{ invocations: [...] }`, land here).
 * `invocations`/`phases` are deliberately NOT mapped to `runs` — that
 * equivalence was never verified (out of scope).
 */
export function curateTelemetry(raw: unknown): CycleTelemetry | null {
  if (!isRecord(raw)) return null;

  const req_name = typeof raw["req_name"] === "string" ? raw["req_name"] : undefined;
  const mode = typeof raw["mode"] === "string" ? raw["mode"] : undefined;

  const rawRuns = raw["runs"];
  const runs: CycleRun[] = Array.isArray(rawRuns)
    ? rawRuns.map(curateRun).filter((r): r is CycleRun => r !== null)
    : [];

  return { req_name, mode, runs };
}

/** Plain string comparison (NOT localeCompare) — deterministic desc order,
 *  matching the freeze's "comparación de string" requirement verbatim. */
function compareDesc(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? 1 : -1;
}

/**
 * Sorts cycles by `archived_at` desc (string/lexicographic — YYYY-MM-DD is
 * ordered by construction), tie-broken by `req` desc; `archived_at: null`
 * cycles sort last. [I-10] — with day precision, the tie-break is
 * load-bearing (same-day cycles are common in this vault).
 */
export function sortCycles(cycles: Cycle[]): Cycle[] {
  return [...cycles].sort((a, b) => {
    if (a.archived_at === null && b.archived_at === null) {
      return compareDesc(a.req, b.req);
    }
    if (a.archived_at === null) return 1;
    if (b.archived_at === null) return -1;
    if (a.archived_at !== b.archived_at) {
      return compareDesc(a.archived_at, b.archived_at);
    }
    return compareDesc(a.req, b.req);
  });
}

/**
 * Curates every raw bundle into a typed, sorted `Cycle[]`.
 * [ENMIENDA-3]: `has_telemetry` is DERIVED here (`telemetry !== null`) —
 * the meta.yaml's own `has_telemetry` field is never read (I-9).
 */
export function buildCycles(bundles: RawCycleBundle[]): Cycle[] {
  const cycles: Cycle[] = bundles.map((bundle) => {
    const meta = curateMeta(bundle.metaRaw);
    const telemetry = curateTelemetry(bundle.telemetryRaw);
    return {
      req: bundle.req,
      archived_at: meta.archived_at,
      verdict: meta.verdict,
      has_telemetry: telemetry !== null,
      branch: meta.branch,
      suite_version: meta.suite_version,
      retro: bundle.retro,
      telemetry,
    };
  });

  return sortCycles(cycles);
}
