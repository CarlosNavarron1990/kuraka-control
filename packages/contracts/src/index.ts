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
  kuraka_version: z.string(),
  has_project_layer: z.boolean(),
  default_mode: z.string(),
  focus_scope: z.string().nullable(),
  status: z.enum(["active", "paused", "onboarding", "archived"]),
  last_mount: z.string().nullable(),
  last_sync: z.string().nullable(),
  tags: z.array(z.string()),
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

/**
 * Ayllu map (S9) — the agent/skill/command relationship graph.
 * App-owned closed vocabulary for the doc-on-demand endpoint's `:kind`
 * param, by contrast with the open vault vocabulary `AgentKey`.
 */
export const AylluDocKind = z.enum(["agent", "skill", "command"]);
export type AylluDocKind = z.infer<typeof AylluDocKind>;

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
} as const;
export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];
