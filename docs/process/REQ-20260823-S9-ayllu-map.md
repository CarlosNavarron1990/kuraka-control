# REQ-20260823-S9-ayllu-map: the `/ayllu` view — interactive map of the mounted Kuraka system (Ola A, static)

> Materializes story **S9** of `docs/discovery/spec-v1.md` §6, reframed per the
> validated solution outline `docs/process/INPUT-S9-ayllu-map.md` (2026-08-23):
> the flat agent catalog becomes a navigable graph and the detail gains a full
> prompt viewer. **This cycle ships Ola A (static map) ONLY** — governance tint
> (Ola B) and the live layer (Ola C / S8) are later cycles.
>
> Evidence discipline: every `[VERIFICADO]` fact below is cited from the
> orchestrator digest `docs/process/DIGEST-S9-ayllu-map.md` (command-reproduced,
> rules/17 T1.1(e)) and is NOT re-derived here. Sections A–H references are to
> that digest.

## Workflow Status
- [x] Phase 1: PO Analysis — **DONE** 2026-08-23 (GATE0 PROCEED-WITH-NOTES; gate decisions recorded verbatim in §10)
- [ ] Phase 2: Story Refinement
- [ ] Phase 2.5: Test Planning
- [ ] Phase 3: Architect Review (schema freeze — adjudicates ADR-003 vs ADR-005 for the read path (F5 pre-confirms ADR-003 governs); **amends adr-003:43-47** (F4: "agent catalog = 16" is a stale baked snapshot, vault holds 23); freezes the map projection + the F1 parity-test strategy; freezes the doc-endpoint containment mechanism)
- [x] Phase 3.9: **DONE (run early, 0 subagent tokens)** 2026-08-23 — `baseline_red` EMPTY; 2 pre-existing BLOCKERs open (PF-1, PF-2), see §10.1. Original scope: gate pre-flight — baseline **all 6** gate commands, per workspace (digest H; T7.1), never piped
- [ ] Phase 4: Implementation (4a backend → 4b frontend; green = lint + typecheck + test in BOTH workspaces)
- [ ] Phase 5: Code Review
- [ ] **Phase 5.5: Security Review — MANDATORY** (F2: user-controlled `:kind`/`:id` path segments reach vault path resolution; no containment helper exists on this branch)
- [ ] Phase 6: Tests
- [ ] Phase 6.5: E2E — **SKIPPED** (no Playwright harness anywhere in the repo — digest C, positive-controlled; user-approved F3: coverage moves to the 6.8 runtime smoke)
- [ ] Phase 6.7: Deployment Verification — **SKIPPED** (local single-user app; no Docker/nginx/CI surface; `make build` folded into the 6.8 gate — digest G)
- [ ] Phase 6.8: Runtime smoke (open `/ayllu` in the browser against the real vault; verify the outcome sentence verbatim)
- [ ] Phase 7: Final Audit

**Pipeline rationale (user-approved, digest G):** Normal mode, phases
1 · 2 · 2.5 · 3 · 3.9 · 4a→4b · 5 · 5.5 · 6 · 6.8 · 7. This cycle is
**read-only over the vault** (writes: none), but it introduces the app's first
user-controlled-input→filesystem path (F2), so 5.5 is not optional.

---

## 0. GATE0 — CLARIFY (requirement-consistency-check)

**Status: PROCEED-WITH-NOTES** — no unanswerable blocker; the three open
questions carry PO recommendations to confirm at this gate (per skill §5, the
orchestrator records the user's answers verbatim under §10).

### Gate decisions (recommendation attached — confirm before Phase 2)

| # | Class | Finding | Recommendation | Decided by |
|---|---|---|---|---|
| Q1 | C2/C6 | `AgentKey` is a closed 16-enum (`packages/contracts/src/index.ts:13-31` [VERIFICADO A]) while the vault mounts 23 agents — validation would reject the 7 on-demand agents. Widening it supersedes adr-003:43-47's recorded consequence "agent catalog = 16" (F4) | **Open it: `z.string()` + basename regex** (see §6.1). Consumer blast radius is 2 source files, 0 runtime call sites [VERIFICADO B]. PO-level recommendation; **Phase 3 formalizes the ADR-003 amendment** (the ADR's *rule* — "catalog count comes from `agents/*.md`" — survives; the baked number does not) | User confirms direction at this gate; architect freezes + amends ADR |
| Q2 | C2 | 7 of 23 agents have no `--ag-*` color token (16 exist, no `--ag-default` [VERIFICADO A]); `AgentCard.tsx` resolves `var(--ag-${agentKey})` dynamically, so a missing token renders no color | **Authored S12 palette for the 7 new agents + a mandatory `--ag-default` fallback token.** Rationale: keeps design coherence with the S12 Quipu palette; the map payload carries `model`, so the tier (fable/opus/sonnet/haiku) can be shown as a *badge* without overloading color semantics; `--ag-default` (not the authored list) is what protects against future agent #24 — satisfying "no hardcoded data" where it matters (identity), while color stays presentation | PO-level; user may veto at this gate |
| Q3 | C2/C7 | Graph layout: frontend-computed vs per-user persistence in `localStorage` (zustand) + "Reordenar" button — materially changes S9-3's size | **Ola A: deterministic frontend-computed layout (lanes by phase/kind) + in-session drag (draggable nodes are in the outline, surface 6). DEFER `localStorage` persistence + "Reordenar" to a follow-up.** Rationale: persistence adds a state store + reset UX for zero Ola-A outcome value; the outcome sentence does not require it; safe default = smaller scope | **User decides at this gate** (scope size) |
| Q4 | — | `kuraka.lock` drift (`0.3.4`/2026-06-07 vs manifest `suite_version 1.1.0` [VERIFICADO A]) | **ALREADY DECIDED by the user (digest G): OUT of scope** — follow-up to the vault. Recorded in §11; not re-opened | User (decided 2026-08-23) |

### GATE0 findings not carried by the INPUT doc (from digest F — both change story content)

- **F1 (C4 — pre-existing implementation, shape conflict).** The vault's
  `kuraka-map.py` already emits this graph (real run [VERIFICADO F1]: keys
  `generated, suite, agents(23), edges(20), skills(28), skillLinks(42),
  hooks(4), scripts(2), commands(14), rules(6)`), **but each agent node embeds
  `raw` — the entire `.md`** — while the planned endpoints split
  map-without-prompts from doc-on-demand. Additionally `kuraka-map.py:31`
  hardcodes `VAULT = Path(__file__).resolve().parent` and takes no target
  argument, so any parity test is environment-bound to the real vault.
  **REQ position (Phase 3 freezes it):** the outline's row-9 "contract test"
  CANNOT be a deep-equal — it becomes a **projection comparison** (see §6.3),
  and it runs **conditionally** (skip-if-vault-absent) or as an
  orchestrator-run 6.8 verification, never as a hard CI-style gate. This is a
  **divergence from the validated outline** — surfaced in §12, not silently
  absorbed.
- **F2 (security — untrusted path param reaches the filesystem).**
  `GET /api/ayllu/doc/:kind/:id` resolves user input into a vault path —
  invariant E.5 (path containment) directly engaged. **No containment helper
  exists on this branch** (`writeFirewall.ts` lives only on
  `origin/feat/s1-registry-projects` [VERIFICADO F2]). Containment is therefore
  an **explicit acceptance criterion of S9-2** (§6.2), not an implementer
  choice, and **Phase 5.5 is mandatory**.

### Notes (assumptions with safe defaults — recorded, proceeding)

- **C5 — marker coverage `[ASUNCIÓN]`:** not every agent `.md` necessarily
  carries the body markers (`**Phase:**`, `**Receives from:**`,
  `**Delivers to:**`, `**Trigger:**`). Safe default (matches outline surface 9
  and the reference impl's observed 23 agents / 20 edges): an agent without
  markers renders as a **node without edges** — never a parse error, never an
  omitted node.
- **Count fragility:** the outcome sentence names "los 23 agentes" — that is
  today's live count, verified by 6.8 against the real vault. **No test may
  hardcode 23/28/14** (digest C confirms zero count-asserting tests exist
  today, positive-controlled; do not introduce the fragility F4 documents).
- **Config classification:** new env vars = **none** (REQUIRED: 0,
  DEFAULTED: 0). `env.vaultRoot` already resolves the vault
  (`backend/src/config/env.ts:7` [VERIFICADO A]).
- **Contract-first GATE:** the "external contract" here is the vault filesystem
  + the reference emitter; both are captured by real observation (digest A +
  F1 real run), not described from memory. No UNVERIFIED contract remains.

---

## 1. Requirement Summary

Build the **`/ayllu`** view: an interactive graph of the Kuraka system mounted
in this project — agents, their relay edges, their skills, and the commands —
read **live from the vault filesystem** per request (ADR-003), where each node
opens the **full `.md` prompt** of the agent/skill/command it represents. The
backend parses the vault directly in TypeScript (outline §4 proposal,
pre-confirmed by F5: ADR-005's decision body covers only governance *actions*,
not reads; Phase 3 adjudicates formally). Nothing about the catalog is
hardcoded in the frontend.

## 2. Outcome sentence (verbatim — Phase 6.8 verifies exactly this)

> **Cuando este ciclo cierre, el usuario puede abrir `/ayllu` y ver los 23
> agentes montados con sus relevos y skills leídos del vault real, y abrir el
> prompt completo de cualquiera de ellos — sin que ningún dato esté hardcodeado
> en el frontend.**

## 3. Scope

### In Scope
- `packages/contracts/src/index.ts` — MODIFY: new zod schemas `AylluMap`,
  `AylluAgent`, `AylluEdge`, `AylluSkill`, `AylluCommand`, `AylluDoc`; widen
  `AgentKey` per §6.1 (gate decision Q1).
- `frontend/src/theme/tokens.css` — MODIFY: +7 `--ag-*` tokens +
  **`--ag-default` fallback** (gate decision Q2).
- `backend/src/services/ayllu-map.ts` — CREATE: live parse with `gray-matter`
  (already a dependency, `backend/package.json:19` [VERIFICADO A]) of
  `<vault>/agents/*.md` frontmatter + body markers (backtick references =
  edges), `<vault>/skills/*.md`, `<vault>/commands/*.md`; vault root from
  `env.vaultRoot`.
- `backend/src/routes/ayllu.ts` — CREATE: `GET /api/ayllu/map` (graph,
  **without** prompts) and `GET /api/ayllu/doc/:kind/:id` (raw `.md` on
  demand), mirroring the `health.ts` route pattern
  (`backend/src/routes/health.ts:1-17` [VERIFICADO A]); **path containment per
  §6.2 as an explicit AC**.
- `backend/src/index.ts` — MODIFY: `app.use("/api", aylluRouter)` next to
  `healthRouter` (`backend/src/index.ts:17` [VERIFICADO A]).
- `frontend/src/routes/Ayllu.tsx` — CREATE: pan/zoom canvas, draggable nodes
  (in-session only per Q3 recommendation), directional-flow edges, side card,
  prompt viewer.
- `frontend/src/components/graph/*` — CREATE: graph components **reusing the
  S12 design system** (`AgentCard`, `GovernanceBadge`, tokens) — no new
  hardcoded colors (components use `var(--…)` only).
- `frontend/src/App.tsx` — MODIFY: `<Route path="/ayllu" …/>` + Landing link
  (next to `/showcase`).
- Tests — CREATE: backend parser fixtures (agent with/without markers; unknown
  agent does not break), containment refusal vectors, error-envelope cases;
  frontend graph render from an `AylluMap` fixture; the F1 projection parity
  check per Phase 3's decision (§6.3).

### Out of Scope
- **Per-project governance** (framework-vs-override tint, override diff,
  project selector) — Ola B, later cycle; needs S1/S2.
- **Live layer** (nodes lighting up, SSE, `HOOK-LOG.jsonl` watcher) — Ola C /
  story S8; requires revisiting `adr-004-live-state-watcher` first.
- **Prompt editing from the UI** — touches the write-firewall (ADR-006); not
  opened here. **This cycle writes nothing** (digest E.1).
- **Budget/telemetry bars per node** — depends on S6.
- **Any change to the vault** (`kuraka-map.py`, hooks) — this cycle is
  read-only over the vault.
- **`kuraka.lock` drift fix** — user-decided OUT (digest G); vault follow-up,
  §11. Root cause: mount `--update` does not rewrite the lock.
- **Graph-layout persistence** (`localStorage`/zustand + "Reordenar") — per Q3
  recommendation, deferred (pending user confirmation at this gate).
- **hooks / scripts / rules nodes in the map** — the requirement names agents,
  relays, skills, commands; the reference emitter's `hooks/scripts/rules` keys
  are excluded from the v1 projection (§6.3, Phase 3 confirms).

## 4. Table Inventory

**N/A — no database** (`orm: none`; the vault filesystem IS the store,
adr-003). Filesystem surfaces touched — **all READ-only, zero writes**
(`multi_tenant: false`; tenant column omitted):

| Path | Action | Justification |
|---|---|---|
| `<vault>/agents/*.md` (23) | READ | Agent nodes + relay edges + skill links |
| `<vault>/skills/*.md` (28) | READ | Skill nodes |
| `<vault>/commands/*.md` (14) | READ | Command nodes |

The one-writer invariant (E.1) is untouched: no `WriteFirewall`, no
`ScriptRunner`, no spawn — pure reads through the repository layer.

## 5. Affected Endpoints

| Method | Path | Action | Auth |
|--------|------|--------|------|
| GET | `/api/ayllu/map` | CREATE — the full graph **without any prompt bodies** | N/A (local single-user) |
| GET | `/api/ayllu/doc/:kind/:id` | CREATE — raw `.md` of one node, on demand; `kind ∈ agent\|skill\|command` | N/A |

**Request/response shapes (recommended; Phase 3 freezes):**

- `GET /api/ayllu/map` → `200 AylluMap` (see §6.3). Empty catalog (unmounted
  vault dir) → `200` + `empty: true` (empty is NOT an error — digest D).
- `GET /api/ayllu/doc/:kind/:id` → `200 AylluDoc`
  `{ kind, id, raw }` where `raw` is the complete `.md` text.

**Error → status map (digest D, `[VERIFICADO]` from
`.claude/project/conventions/api-contract.md`; envelope is exactly
`{ error: { code, message, detail? } }` — `ApiError` already exists at
`packages/contracts/src/index.ts:37-44`):**

| Condition | Status | Envelope |
|---|---|---|
| OK | 200 | payload |
| Empty collection | **200** + `empty: true` | *empty is NOT an error* |
| Unknown `:kind` / `:id` (well-formed but no such file) | 404 | `{error:{code:"NOT_FOUND",…}}` |
| Malformed `:id` / `:kind` (fails §6.2 validation — includes any containment-relevant shape) | 400 | `{error:{code:"BAD_REQUEST",…}}` (exact code constant frozen in Phase 3) |
| Vault path unreadable | 5xx | `{error:{code:"VAULT_UNREADABLE",…}}` |
| Resolved path escapes containment | **refuse before any read** — surfaced as 400/404, never a read | §6.2; must throw internally (E.5) |

## 6. Contracts & critical decisions

### 6.1 `AgentKey` (gate decision Q1 — recommended: open string)

Recommendation: **`AgentKey = z.string().regex(/^[a-z0-9_-]+$/)`** (branded if
the architect prefers), replacing the closed 16-literal enum.

- **Why:** the vault catalog is *external, live-read vocabulary* — the exact
  class the project's own LL-008 precedent assigns to `z.string()` ("app-owned
  vocab stays `z.enum`; external vault vocab stays `z.string()`",
  REQ-20260704 §10.8). A closed enum re-bakes a snapshot: it already went
  stale once (16→23, F4) and would go stale again at agent #24 — breaking the
  backend on a vault change, which is exactly what the outline forbids.
- **Blast radius [VERIFICADO B]:** 2 source files
  (`frontend/src/components/AgentCard.tsx`, `packages/contracts/src/index.ts`);
  0 runtime call sites; the 6 literal `agentKey=` usages in `Showcase.tsx` are
  all inside the current 16, so they keep compiling.
- **ADR impact (F4):** supersedes adr-003:43-47's consequence "agent catalog =
  16". The amendment (rule survives, number removed) is a **Phase 3
  deliverable**, not a Phase 4 edit.
- By contrast, `AylluDoc.kind` is **app-owned route vocabulary** →
  `z.enum(["agent","skill","command"])` (closed, correctly).

### 6.2 Doc-endpoint containment (F2 — explicit AC, not implementer choice)

`GET /api/ayllu/doc/:kind/:id` MUST enforce, in order, before any fs read:

1. `:kind` validates against the closed enum → else 404/400 (no path built).
2. `:id` validates against the strict basename regex `/^[a-z0-9_-]+$/` —
   rejects `..`, separators, absolute paths, NUL, drive letters, `%2e`-style
   input **by construction** → else 400.
3. Candidate = `<vault>/<kindDir>/<id>.md`; `realpath` the candidate and
   verify **parent equality** with the resolved kind directory (flat — any
   nesting refused).
4. Symlink dirents are rejected (a symlink reports neither `isFile()` nor
   `isDirectory()` — the S4 lesson, digest E.5).
5. Missing file after all checks → 404. A containment violation is **never**
   surfaced distinguishably from 404/400 in a way that leaks vault structure.

The refusal-vector battery (traversal, nesting, symlink, absolute, encoded)
is a mandatory test AC of S9-2, and Phase 5.5 replays it over HTTP.
**Dependency note (rules/18):** the 6-step containment pattern already exists
in `writeFirewall.ts` on `origin/feat/s1-registry-projects` — see §7.

### 6.3 Map projection + F1 parity strategy (Phase 3 freezes)

Recommended `AylluMap` projection (mirrors the reference emitter's real output
[VERIFICADO F1] minus what the plan splits out or the requirement excludes):

- `AylluMap = { generated, suite, agents: AylluAgent[], edges: AylluEdge[], skills: AylluSkill[], skillLinks: AylluEdge[], commands: AylluCommand[], empty?: boolean }`
- `AylluAgent = { id: AgentKey, model, maxTurns?, tools?, disallowed?, memory?, skills: string[], desc, phase? }` — **the `raw` field is deliberately ABSENT** (that is what `doc/:kind/:id` serves).
- `hooks`, `scripts`, `rules` keys of the reference output: **excluded** from
  the v1 map (not named by the requirement) — Phase 3 confirms.

**Parity test position (REQ stance on F1, for Phase 3 to freeze):** compare
**projections, not bytes** — node id sets, edge sets, and per-collection sizes
between the endpoint (against the real vault) and `python3 <vault>/kuraka-map.py`
output with `raw` stripped. Because `kuraka-map.py:31` self-targets its own
directory, the test is environment-bound: run it **skip-if-vault-absent**, or
demote it to an orchestrator-run 6.8 verification. It must never hardcode
23/28/14 (GATE0 note).

## 7. Affected Services & Repositories

| File | Action | Description |
|------|--------|-------------|
| `packages/contracts/src/index.ts` | MODIFY | Ayllu schemas + `AgentKey` widening (§6.1). No symbol is removed; `AgentKey` is re-shaped in place (consumer set verbatim in digest B — 2 source files; the repo-wide grep obligation is satisfied by digest B and re-run by the architect per protocol) |
| `backend/src/services/ayllu-map.ts` | CREATE | Live vault parse (gray-matter frontmatter + body-marker/backtick edge extraction); pure transform over repository-read file contents |
| `backend/src/repositories/` (ayllu reader — exact file per architect) | CREATE | fs access stays out of the service per `architecture.layers`: directory listing + file reads + containment (§6.2) live at the repository seam |
| `backend/src/routes/ayllu.ts` | CREATE | Two GET routes; zod-validated params; error envelope mapping (§5) |
| `backend/src/index.ts` | MODIFY | Mount `aylluRouter` |
| `frontend/src/theme/tokens.css` | MODIFY | +7 `--ag-*` + `--ag-default` (Q2) |
| `frontend/src/routes/Ayllu.tsx` | CREATE | The view (canvas, side card, prompt viewer) |
| `frontend/src/components/graph/*` | CREATE | Graph components over the S12 design system |
| `frontend/src/App.tsx` | MODIFY | Route + Landing link |
| backend + frontend tests | CREATE | Per §3 In-Scope last bullet + §6.2 refusal battery |

**Duplication proposal (rules/18 — propose, do NOT execute here):**
- **Refactor propuesto**: read-side path-containment helper
  - **Ubicación actual**: containment steps embedded in `writeFirewall.ts`
    (only on `origin/feat/s1-registry-projects`); this cycle re-instantiates
    the pattern read-side on this branch (F2 leaves no reuse path today)
  - **Ubicación propuesta**: shared `backend/src/repositories/pathContainment.ts`
    when the branches converge
  - **Consumidores**: writeFirewall (write side) + ayllu reader (read side) = 2
  - **Complejidad**: S · **Riesgo divergencia**: bajo
  - **Acción**: follow-up at branch-merge time — NOT this ticket

## 8. Dependencies

- `gray-matter ^4.0.3` — already present [VERIFICADO A]. **No new npm
  dependency** unless the frontend graph needs one (Phase 2/3 may propose a
  pan/zoom lib; default recommendation: none — SVG/CSS transform, consistent
  with the prototype).
- `env.vaultRoot` (`backend/src/config/env.ts:7`) — existing. New env vars: 0.
- S12 design system (`AgentCard`, `GovernanceBadge`, `tokens.css`) — shipped on
  this branch.
- Reference implementation `kuraka-map.py` (vault) — read-only reference + CLI
  offline; **not** a runtime dependency (no subprocess per request).
- Gate commands: the 6 per-workspace commands of digest H, never piped (T7).

## 9. Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| Path traversal / symlink escape via `doc/:kind/:id` (first user-input→fs path in the app; no containment helper on this branch) | **High** | §6.2 five-step containment as explicit AC; refusal-vector tests; mandatory Phase 5.5 HTTP replay; symlink-dirent rejection (S4 lesson) |
| `AgentKey` stays a closed enum and rejects the 7 on-demand agents (or agent #24 later) | **High** | Gate decision Q1: open string per §6.1 + Phase 3 ADR-003 amendment (F4) |
| Contract drift between the TS parser and `kuraka-map.py` (two parsers of the same `.md` conventions) | Medium | Projection parity check (§6.3, Phase-3-frozen strategy); `kuraka-map.py` stays the reference impl; divergence surfaced, not silently absorbed (§12) |
| Parser breaks on a marker-less / unconventional agent file | Medium | C5 safe default: node without edges, never an error; fixture tests for with/without markers |
| Tests bake today's counts (23/28/14) and go stale like adr-003 did | Medium | GATE0 note: no hardcoded counts anywhere (digest C: none exist today — keep it that way); 6.8 verifies "23" against the live vault only |
| Missing `--ag-*` token renders a colorless node for new agents | Low | `--ag-default` fallback token (Q2) — mandatory regardless of palette choice |
| Per-request parse of 65 files slows the most-visited view | Low | Single local user; live-read is the ADR-003 contract (no stale cache — E.6); measure in 6.8, optimize only on evidence |
| Vault unmounted/unreadable at request time | Low | `VAULT_UNREADABLE` 5xx envelope + `empty: true` semantics for empty dirs (digest D); never swallow a missing path (E.6) |

## 10. Resolved clarifications

Recorded **verbatim** by the orchestrator from the user's answers at the
Phase 1 gate (2026-08-23). All three PO recommendations were CONFIRMED as
recommended, so the REQ body already agrees — no body edit was required
(rule 19 R-ESPEJO).

| # | User's answer (verbatim option chosen) | Effect |
|---|---|---|
| **Q1** | *"Abrir a z.string() + regex (Recomendado)"* | `AgentKey` becomes an open string with a basename regex, per §6.1. **Phase 3 must formally amend `adr-003:43-47`** — the rule ("catalog count comes from `agents/*.md`") survives; the baked number 16 dies. |
| **Q2** | *"Paleta S12 + --ag-default (Recomendado)"* | 7 authored Quipu-palette tokens for the uncolored agents **plus a mandatory `--ag-default` fallback**. Model tier renders as a badge, not as color. |
| **Q3** | *"Calculado + drag en sesión (Recomendado)"* | Deterministic frontend-computed lane layout + in-session drag. `localStorage`/zustand persistence and the "Reordenar" button are **DEFERRED** to the follow-up in §11. |
| **Q4** | Pre-resolved 2026-08-23 | **`kuraka.lock` OUT — vault follow-up** (digest G). Not re-opened. |

### 10.1 Phase 3.9 pre-flight result (orchestrator, run early, 0 subagent tokens)

Run BEFORE Phase 1 rather than after Phase 3, so pre-existing breakage could
not bill itself to implementation. Full record:
`docs/process/checkpoints/REQ-20260823-S9-ayllu-map-state.json`.

**`baseline_red` is EMPTY — zero tests fail** (backend 2/2, frontend 1/1 pass).
Two gates nonetheless do not return green, and **both are pre-existing; neither
is caused by S9**:

- backend lint — exit 2 — **PF-2 DEAD GATE**: ESLint 9 finds no
  `eslint.config.js` under `backend/`, so it can never be green.
  `frontend/eslint.config.js` exists and works.
- backend test — exit 1 — **PF-1 FALSE RED**: all tests pass, then EACCES
  writing `node_modules/.vite/vitest/results.json`.
- frontend test — exit 1 — **PF-1 FALSE RED**: same cause.
- backend typecheck, frontend lint, frontend typecheck — exit 0 — green.

**PF-1 (BLOCKER, needs sudo — user action).** `node_modules` is owned by
`root:staff` (13,950 root-owned entries at the repo root, 4 under `backend/`,
27 under `frontend/`), created by a `sudo npm install` on 2026-08-11 23:24.
The current user is `xmn` (uid 501); a write probe returns `Permission denied`.
**Until this clears, every Phase 4 story gate on the test command reads red
regardless of the code** — the exact mirror of the false-green that `rules/17`
T7 exists to prevent. Phase 4 stays closed until it is fixed.

**PF-2 (BLOCKER, routed to Phase 4a).** Mirror `frontend/eslint.config.js`
into `backend/`. Routed as story **S9-0**; the orchestrator must not write
under `backend/` itself.

## 11. Follow-ups (recorded, OUT of this cycle)

- **`kuraka.lock` drift** — the lock says `kuraka_version: 0.3.4` /
  `mounted_at: 2026-06-07` while `.claude/.kuraka-mount-manifest.json` carries
  `suite_version: 1.1.0` (2026-08-23 mount). **Root cause: the vault mount's
  `--update` mode does not rewrite the lock.** Fix belongs to the vault
  (mount tooling), not this app. Matters later because S2 uses the lock for
  the drift indicator. Carry into the RETRO.
- Read-side containment helper extraction at branch convergence (§7, rules/18).
- Graph-layout persistence ("Reordenar" + zustand/localStorage) — **deferral CONFIRMED by the user 2026-08-23 (Q3)**.
- Ola B (governance tint) and Ola C / S8 (live layer) per the outline.

## 12. Divergence from the validated outline (explicit — for the Phase 1 gate)

One divergence, forced by observed evidence (F1), not preference: outline
surface row 9 states the contract test as "la salida de `kuraka-map.py --out`
debe coincidir con la del endpoint". A byte/deep-equal match is **impossible
as stated**: the reference embeds `raw` (full prompts) in map nodes while the
planned endpoints split map from doc, and the script self-targets the real
vault with no target argument. This REQ re-states it as a **projection parity
check with an environment guard** (§6.3). Everything else in the outline is
carried unchanged.

## 13. Proposed Stories

| # | Title | Complexity | Dependencies |
|---|-------|------------|--------------|
| S9-1 | **Contracts: Ayllu schemas + `AgentKey` widening** — `AylluMap/AylluAgent/AylluEdge/AylluSkill/AylluCommand/AylluDoc` zod schemas per §6.3; `AgentKey` → open string per §6.1 (with `AgentCard`/`Showcase` still compiling — digest B says they will); error-code constants for the new envelope cases. **The contract lands first: nothing downstream consumes an unfrozen seam** | S | None |
| S9-2 | **Backend: live vault map service + `/api/ayllu` routes + containment** — repository reader (fs + §6.2 containment), `ayllu-map.ts` parser service, `routes/ayllu.ts`, `index.ts` mount; tests: parser fixtures (with/without markers, unknown agent), §6.2 refusal-vector battery, error-envelope cases, §6.3 parity check per Phase 3's F1 decision | L | S9-1 |
| S9-3 | **Frontend: `/ayllu` graph view** — tokens (+7 `--ag-*`, `--ag-default`), `Ayllu.tsx` (pan/zoom, in-session drag, side card, prompt viewer via `doc/:kind/:id`), `components/graph/*` over S12, `App.tsx` route + Landing link; tests: graph render from an `AylluMap` fixture, `--ag-default` fallback render | L | S9-1 (types); S9-2 (live endpoint, for the 6.8 smoke) |

Sequential (T6 posture): S9-1 → S9-2 → S9-3, with both workspaces' gates green
between stories. Testable AC anchors (refiner expands, LL-011): S9-1 — old
16-literal usages still typecheck; S9-2 — every §6.2 vector refused with
nothing read, marker-less agent yields an edge-less node, map response carries
no `raw`; S9-3 — fixture graph renders N nodes for N fixture agents (fixture-
relative, never 23), unknown agent key renders with `--ag-default`, prompt
viewer shows the doc endpoint's `raw` verbatim.

---

**Gate question for the user:** Does this REQ accurately capture the
requirement — in particular Q1 (`AgentKey` → open string, superseding
adr-003's baked "16"), Q2 (authored palette + `--ag-default`), Q3 (defer
layout persistence), and the §12 restatement of the parity test? Any changes
before we proceed to Story Refinement?
