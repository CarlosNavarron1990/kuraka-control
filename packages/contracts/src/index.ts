/**
 * @kuraka-control/contracts
 *
 * The single source of truth for the HTTP API seam between backend (validation)
 * and frontend (types). zod schemas here; `z.infer` types both sides.
 *
 * Seeded by arki — minimal shapes for S1 (registry). Stories add schemas as
 * endpoints are built. See docs/arquitectura/adr-002-layout-workspaces.md.
 */
import { z } from "zod";

/**
 * Per-agent color key — matches a `--ag-*` token in tokens.css (falls back
 * to `--ag-default` for any basename not authored as a dedicated token; see
 * frontend AgentCard.tsx / GraphNode.tsx).
 *
 * Open string constrained to the vault's basename shape (adr-003 Amendment,
 * REQ-20260823-S9 §6.1 / D2): the catalog count is "count `agents/*.md` at
 * read time" — no baked literal list.
 */
export const AGENT_KEY_PATTERN = /^[a-z0-9_-]+$/;
export const AgentKey = z.string().regex(AGENT_KEY_PATTERN);
export type AgentKey = z.infer<typeof AgentKey>;

/** Two-color governance (C6 / ADR-007). */
export const Governance = z.enum(["framework", "project"]);
export type Governance = z.infer<typeof Governance>;

/** Uniform error envelope (no silent failure — conventions/api-contract.md). */
export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    detail: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

/** Registry entry — projection of <vault>/projects/*.md frontmatter (S1). */
export const ProjectSummary = z.object({
  name: z.string(),
  path: z.string(),
  stack: z.string(),
  kuraka_version: z.coerce.string(),
  has_project_layer: z.boolean(),
  default_mode: z.string(),
  status: z.string(),
  repo_url: z.string().nullable(),
  focus_scope: z.string().nullable(),
  last_mount: z.string().nullable(),
  last_sync: z.string().nullable(),
  tags: z.array(z.string()),
  governance: z.literal("project"),
});
export type ProjectSummary = z.infer<typeof ProjectSummary>;

export const ProjectListResponse = z.object({
  projects: z.array(ProjectSummary),
  empty: z.boolean(),
});
export type ProjectListResponse = z.infer<typeof ProjectListResponse>;

/** Governance action result — surfaces subprocess facts (ADR-005). */
export const ActionResult = z.object({
  exitCode: z.number(),
  stdout: z.string(),
  stderr: z.string(),
  durationMs: z.number(),
  requiresRestart: z.boolean().optional(),
});
export type ActionResult = z.infer<typeof ActionResult>;

// ---- S2: Project Detail + Drift ------------------------------------------------

/** Drift state — app-owned closed vocabulary (LL-008 → z.enum is correct). */
export const DriftState = z.enum([
  "up_to_date",   // lock == vault  (segment-wise equal)
  "behind",       // lock <  vault
  "ahead",        // lock >  vault  (vault rolled back / pre-release lock)
  "not_pinned",   // no readable kuraka.lock on disk  (MAJORITY: 7/8 today)
  "unknown",      // vault version unreadable OR either version not semver
]);
export type DriftState = z.infer<typeof DriftState>;

export const Drift = z.object({
  state: DriftState,
  lock_version: z.string().nullable(),           // <project>/kuraka.lock kuraka_version; null if absent/unreadable/missing-field
  vault_version: z.string().nullable(),          // DEFAULT_VERSION from kuraka-init.py; null if unreadable/regex-miss
  registry_version: z.string(),                  // mirror of ProjectSummary.kuraka_version (already string in S1)
  registry_matches_lock: z.boolean().nullable(), // null when lock_version is null (nothing to compare)
});
export type Drift = z.infer<typeof Drift>;

// ---- S3: Project Config projection ----------------------------------------------

/** Curated projection of <project>/kuraka.config.yaml (S3).
 *  Every VALUE field mirrors an EXTERNALLY-OWNED vocabulary → z.string()/z.number(),
 *  ALL nullable. NO z.enum (LL-008). architecture_layers defaults to [] (never null).
 *  The raw parse is NOT validated strictly: unknown keys are curated away & ignored. */
export const ProjectConfig = z.object({
  backend_language: z.string().nullable(),   // stack.backend.language
  backend_framework: z.string().nullable(),  // stack.backend.framework
  frontend_language: z.string().nullable(),  // stack.frontend.language
  frontend_framework: z.string().nullable(), // stack.frontend.framework
  architecture_layers: z.array(z.string()),  // architecture.layers — [] when absent/empty/not-an-array
  state_mgmt: z.string().nullable(),         // stack.frontend.state_mgmt
  naming_language: z.string().nullable(),    // conventions.naming_language
  max_file_loc: z.number().nullable(),       // conventions.max_file_loc
  max_function_loc: z.number().nullable(),   // conventions.max_function_loc
  default_mode: z.string().nullable(),       // workflow.default_mode
});
export type ProjectConfig = z.infer<typeof ProjectConfig>;

/** Detail = frozen summary + S2 drift + S3 config. Composition, NOT redefinition.
 *  drift FROZEN by SCHEMA-FROZEN-S2 — unchanged. */
export const ProjectDetail = ProjectSummary.extend({
  drift: Drift,                      // FROZEN by SCHEMA-FROZEN-S2 — unchanged
  config: ProjectConfig.nullable(),  // null = no/unreadable/malformed config file
});
export type ProjectDetail = z.infer<typeof ProjectDetail>;

// ---- S4: Project Layer tree + file-read -------------------------------------

/** Recursive layer tree node. z.lazy is REQUIRED for the self-reference;
 *  an explicit type annotation (LayerNodeShape) is REQUIRED for z.lazy. */
export type LayerNodeShape = {
  name: string;
  type: "dir" | "file";
  rel_path: string;
  size_bytes: number | null;
  children?: LayerNodeShape[];
};

export const LayerNode: z.ZodType<LayerNodeShape> = z.lazy(() =>
  z.object({
    name: z.string(),                        // basename, externally-owned → z.string()
    type: z.enum(["dir", "file"]),           // APP-DERIVED discriminator — the ONLY enum (LL-008)
    rel_path: z.string(),                    // POSIX rel path under the layer root
    size_bytes: z.number().nullable(),       // file: stat.size; dir: null
    children: z.array(LayerNode).optional(), // present iff type === "dir"
  }),
);

export const LayerTreeResponse = z.object({
  has_layer: z.boolean(),                    // computed from LIVE dir stat, NOT registry flag
  root_rel: z.string(),                      // constant ".claude/project"
  nodes: z.array(LayerNode),                 // [] when dir absent OR empty
  empty: z.boolean(),                        // true ⇔ has_layer && nodes.length === 0
  truncated: z.boolean(),                    // true ⇔ MAX_DEPTH or MAX_ENTRIES cap hit
});
export type LayerTreeResponse = z.infer<typeof LayerTreeResponse>;

export const LayerFileResponse = z.object({
  rel_path: z.string(),                      // echo of the VALIDATED rel (never the abs path)
  name: z.string(),                          // basename
  content: z.string().nullable(),            // null ⇔ too_large || binary
  size_bytes: z.number(),                    // actual stat.size on disk
  truncated: z.boolean(),                    // reserved; v1 ALWAYS false
  too_large: z.boolean(),                    // true ⇔ size_bytes > LAYER_FILE_MAX_BYTES
  binary: z.boolean(),                       // true ⇔ NUL byte in first BINARY_SAMPLE_BYTES
});
export type LayerFileResponse = z.infer<typeof LayerFileResponse>;

// ---- S5a: RETRO Triage (READ-ONLY projection of <vault>/retro-triage/*.md) ----
// ALL vocab fields mirror externally-owned vault values → z.string(), NO z.enum (LL-008).
// Map known values → UI variant at the component layer with a neutral fallback.

/** One row of a triage doc's findings table. Externally-owned vocab → permissive. */
export const TriageFinding = z.object({
  id: z.string().nullable(),           // "#" cell: P1.. or 1.. ; null on blank
  finding: z.string().nullable(),      // description (may contain commas/parens)
  routing: z.string().nullable(),      // framework|project (md bold stripped) — UI→governance color
  target_file: z.string().nullable(),  // backticks stripped
  severity: z.string().nullable(),     // HIGH|MED|... — externally-owned
  status: z.string().nullable(),       // applied|pending|... — externally-owned
});
export type TriageFinding = z.infer<typeof TriageFinding>;

/** One triage doc = frontmatter meta + findings + rationale prose. */
export const TriageDoc = z.object({
  id: z.string(),                      // filename minus ".md" (e.g. "2026-06-06-sie_v2")
  project: z.string().nullable(),
  source: z.string().nullable(),
  date: z.string().nullable(),         // YYYY-MM-DD verbatim, NOT a Date
  decision: z.string().nullable(),     // pending|applied|rejected|deferred — externally-owned
  applied: z.boolean().nullable(),
  tags: z.array(z.string()),           // [] never null
  findings: z.array(TriageFinding),    // [] when table absent/all-blank
  rationale: z.string().nullable(),    // raw md under "## Decisions & rationale"
});
export type TriageDoc = z.infer<typeof TriageDoc>;

export const TriageListResponse = z.object({
  docs: z.array(TriageDoc),
  empty: z.boolean(),                  // true ⇔ docs.length === 0 (api-contract: empty≠error)
});
export type TriageListResponse = z.infer<typeof TriageListResponse>;

// ---- S5b-1: RETRO Triage WRITE actions (request/response) ----------------------
// App-OWNED action input vocabulary → z.enum is correct (LL-008 exception).

export const TriageRouting = z.enum(["framework", "project"]);
export type TriageRouting = z.infer<typeof TriageRouting>;

export const TriageRouteRequest = z.object({
  finding_id: z.string(),          // REQUIRED — a card has no single routing
  routing: TriageRouting,
});
export type TriageRouteRequest = z.infer<typeof TriageRouteRequest>;

export const TriageDeferRequest = z.object({
  finding_id: z.string().optional(),   // absent = card-level defer
});
export type TriageDeferRequest = z.infer<typeof TriageDeferRequest>;

export const TriageRejectRequest = z.object({
  finding_id: z.string().optional(),   // absent = card-level reject
});
export type TriageRejectRequest = z.infer<typeof TriageRejectRequest>;

export const TriageActionResponse = z.object({
  doc: TriageDoc,                       // freshly re-read doc (disk truth)
});
export type TriageActionResponse = z.infer<typeof TriageActionResponse>;

// Error-code constants (frontend checks by constant, not string literal).
export const TRIAGE_ERROR_WRITE_FAILED = "WRITE_FAILED" as const;
export const TRIAGE_ERROR_PATH_FORBIDDEN = "PATH_FORBIDDEN" as const;
export const TRIAGE_ERROR_NOT_FOUND = "NOT_FOUND" as const;
export const TRIAGE_ERROR_BAD_REQUEST = "BAD_REQUEST" as const;

// ---- S5b-2: RETRO apply (RL-4 confirm-token / RL-5 conflict) ----------------
// App-OWNED transition vocabulary → z.enum is the LL-008 EXCEPTION (precedent:
// DriftState / Governance / TriageRouting are already z.enum in this file).
export const RetroState = z.enum([
  "SinTriar", "Enrutado", "Aplicado", "Diferido", "Rechazado", "ApplyFailed",
]);
export type RetroState = z.infer<typeof RetroState>;

export const TriageApplyRequest = z.object({
  finding_id: z.string().optional(),    // present = finding-scoped (the supported path)
  confirm_token: z.string().optional(), // required only for a framework-routed finding
});
export type TriageApplyRequest = z.infer<typeof TriageApplyRequest>;

export const TRIAGE_ERROR_CONFIRM_REQUIRED = "CONFIRM_REQUIRED" as const;
export const TRIAGE_ERROR_CONFLICT = "CONFLICT" as const;

/**
 * Ayllu map (S9) — the agent/skill/command relationship graph.
 * App-owned closed vocabulary for the doc-on-demand endpoint's `:kind`
 * param, by contrast with the open vault vocabulary `AgentKey`.
 */
export const AylluDocKind = z.enum(["agent", "skill", "command"]);
export type AylluDocKind = z.infer<typeof AylluDocKind>;

/** App-owned closed vocabulary (like `AylluDocKind`) over an OPEN universe of
 *  agents: the fallback (`ayllu-classify.ts`) guarantees a total function —
 *  every agent id gets a region, even one absent from every `kuraka.md`
 *  table (SCHEMA-FROZEN-REQ-20260825-S9B §1.1). */
export const AylluRegion = z.enum(["cycle", "entry", "on-demand", "unclassified"]);
export type AylluRegion = z.infer<typeof AylluRegion>;

/** `raw` is deliberately ABSENT — served only by `doc/:kind/:id`, never in the map. */
export const AylluAgent = z.object({
  id: AgentKey,
  model: z.string(),
  maxTurns: z.number().optional(),
  tools: z.string().optional(),
  disallowed: z.string().optional(),
  memory: z.string().optional(),
  skills: z.array(z.string()),
  desc: z.string(),
  phase: z.string().optional(),
  region: AylluRegion,
  cyclePhase: z.string().optional(),
});
export type AylluAgent = z.infer<typeof AylluAgent>;

/** Agent relay edges only ("Receives from" / "Delivers to" markers). */
export const AylluEdge = z.object({
  from: z.string(),
  to: z.string(),
});
export type AylluEdge = z.infer<typeof AylluEdge>;

/**
 * Agent-skill link — kept distinct from `AylluEdge` (freeze ruling D3):
 * `kind` records whether the skill is frontmatter-declared ("preloaded")
 * or only body-referenced ("uses"); `preloaded` wins when both hold.
 */
export const AylluSkillLink = z.object({
  agent: z.string(),
  skill: z.string(),
  kind: z.enum(["preloaded", "uses"]),
});
export type AylluSkillLink = z.infer<typeof AylluSkillLink>;

export const AylluSkill = z.object({
  id: z.string(),
  desc: z.string(),
  invocable: z.boolean(),
  fork: z.boolean(),
});
export type AylluSkill = z.infer<typeof AylluSkill>;

export const AylluCommand = z.object({
  id: z.string(),
  desc: z.string(),
  agents: z.array(z.string()),
  skills: z.array(z.string()),
});
export type AylluCommand = z.infer<typeof AylluCommand>;

/**
 * `hooks`, `scripts`, `rules` from the reference emitter are confirmed
 * excluded from the v1 projection (REQ §6.3).
 */
export const AylluMap = z.object({
  generated: z.string(),
  suite: z.string(),
  agents: z.array(AylluAgent),
  edges: z.array(AylluEdge),
  skills: z.array(AylluSkill),
  skillLinks: z.array(AylluSkillLink),
  commands: z.array(AylluCommand),
  empty: z.boolean().optional(),
});
export type AylluMap = z.infer<typeof AylluMap>;

export const AylluDoc = z.object({
  kind: AylluDocKind,
  id: z.string(),
  raw: z.string(),
});
export type AylluDoc = z.infer<typeof AylluDoc>;

/**
 * Error-code constants — generic (not `AYLLU_`-prefixed) because
 * `ApiError.error.code` is already a shared, open vocabulary
 * (`.claude/project/conventions/api-contract.md`); future endpoints reuse
 * these rather than re-stringifying them.
 */
export const ERROR_CODE = {
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
  VAULT_UNREADABLE: "VAULT_UNREADABLE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  PATH_FORBIDDEN: "PATH_FORBIDDEN", // S7b-D (was a literal local to routes/projects.ts)
} as const;
export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

// ---- S6: Archived cycles (RETRO + Telemetría tabs) ------------------------------
export * from "./cycles.js";

// ---- S7-A: Project overrides (tab Agentes) ---------------------------------------
export * from "./overrides.js";

// ---- S7-C: Registry-path drift (header badge) -------------------------------------
export * from "./registryPath.js";

// ---- S7b-A: Project layer appends (jade agent-adjustment procedence) --------------
export * from "./appends.js";

// ---- S7b-D: Override-vs-baseline diff (gold, per-row expand) ---------------------
export * from "./overrideDiff.js";
