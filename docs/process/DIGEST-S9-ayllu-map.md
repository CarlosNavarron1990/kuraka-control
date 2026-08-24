# Context digest — S9 (/ayllu map)

> Pre-extracted by the ORCHESTRATOR on 2026-08-23 (rules/17 T1 + T1.1, rule 19).
> Every item below was reproduced by the command shown. **Do NOT re-derive
> anything marked `[VERIFICADO]`** — cite it and move on. Re-verify only
> `[SIN VERIFICAR]` / `[ASUNCIÓN]`.

## A. Surfaces (all `[VERIFICADO]`)

| Fact | Command | Result |
|---|---|---|
| Vault agents | `ls $V/agents/*.md` + `wc -l` | **23** |
| Vault skills | `ls $V/skills/*.md` + `wc -l` | **28** |
| Vault commands | `ls $V/commands/*.md` + `wc -l` | **14** |
| `AgentKey` enum size | `packages/contracts/src/index.ts:13-31` | **16** |
| `--ag-*` tokens | `grep -c -- "--ag-" frontend/src/theme/tokens.css` | **16** (no `--ag-default`) |
| `gray-matter` dep | `backend/package.json:19` | `^4.0.3` present |
| Vault root resolution | `backend/src/config/env.ts:7` | `env.vaultRoot` |
| Router mount pattern | `backend/src/index.ts:17` | `app.use("/api", healthRouter)` |
| Route pattern to mirror | `backend/src/routes/health.ts:1-17` | 17 LOC, `Router()` + `res.json` |
| `kuraka.lock` drift | `kuraka.lock` vs `.claude/.kuraka-mount-manifest.json` | `0.3.4`/`2026-06-07` vs `suite_version 1.1.0` |

## B. (T1.1-c) FULL consumer set of `AgentKey` — verbatim grep

Command: `grep -rn "AgentKey" --include="*.ts" --include="*.tsx" backend frontend packages`

```
frontend/src/components/AgentCard.tsx:1:import { AgentKey, Governance } from "@kuraka-control/contracts";
frontend/src/components/AgentCard.tsx:6:  agentKey: AgentKey;
packages/contracts/src/index.ts:13:export const AgentKey = z.enum([
packages/contracts/src/index.ts:31:export type AgentKey = z.infer<typeof AgentKey>;
packages/contracts/dist/index.d.ts:12:export declare const AgentKey: z.ZodEnum<[...16 literals...]>
packages/contracts/dist/index.d.ts:13:export type AgentKey = z.infer<typeof AgentKey>;
```

`dist/` is a **build artifact** (stale copy) — not a source consumer.
**Source consumers = 2 files.** Literal `agentKey=` usages: `Showcase.tsx:156,161,166,171,176,181` (6, all inside the current 16).

**Call-site count (T1.1-d): widening `AgentKey` touches 2 source files, 0 runtime call sites.**

## C. (T1.1-a) Count-asserting tests — POSITIVE CONTROL INCLUDED

Command: `grep -rn "toHaveLength\|toHaveCount\|\.length" backend/tests frontend/tests`
Result: **0 matches.**

Positive control (R-CONTROL — proves the greps can hit these files):
`grep -rc "expect" backend/tests/health.test.ts frontend/tests/smoke.test.ts` → `3` and `2`.

**Conclusion: no existing test asserts a count over agents/skills/commands.**
Total existing tests: 2 files, 3 assertions (`backend/tests/health.test.ts`,
`frontend/tests/smoke.test.ts`). No Playwright anywhere
(`find . -name "playwright*"` → 0; absent from all 3 `package.json`).

## D. (T1.1-b) Error class → HTTP status map

From `.claude/project/conventions/api-contract.md` `[VERIFICADO]`:

| Condition | Status | Envelope |
|---|---|---|
| OK | 200 | payload |
| Empty collection | **200** + `empty: true` | *empty is NOT an error* |
| Unknown `:kind`/`:id` | 404 | `{error:{code:"NOT_FOUND",...}}` |
| Vault path unreadable | 5xx | `{error:{code:"VAULT_UNREADABLE",...}}` |
| Path escapes containment | **must throw** | see section E rule 5 |

Envelope is exactly `{ error: { code, message, detail? } }` — `ApiError` already
exists at `packages/contracts/src/index.ts:37-44`.

## E. Hard invariants (BLOCKER-level) — `.claude/project/conventions/fs-and-vault-safety.md`

1. One writer (`WriteFirewall`) — **this cycle writes nothing; read-only.**
3. One spawner (`ScriptRunner`), arg arrays only.
5. **Path containment**: every fs path resolves inside {vault root} ∪ {project roots}; reject `..` and symlink escapes. *(A symlink dirent reports neither `isFile()` nor `isDirectory()` — this bit S4.)*
6. Live reads, no stale cache; never swallow a missing path.

## F. Orchestrator findings the INPUT doc does NOT carry

**F1 — `kuraka-map.py` already emits this graph, and its shape conflicts with the proposed endpoints.**
`python3 $V/kuraka-map.py` → exit 0. Top-level keys:
`generated, suite, agents(23), edges(20), skills(28), skillLinks(42), hooks(4), scripts(2), commands(14), rules(6)`.
Each agent node carries `{id, model, maxTurns, tools, disallowed, memory, skills[], desc, phase, raw}`.
- **`raw` = the entire `.md` text**, embedded in the map node. The plan splits map (*no prompts*) from `doc/:kind/:id` (*raw on demand*). Therefore the section-3 row-9 contract test **cannot be a deep-equal**; it needs a Phase-3-defined projection.
- `kuraka-map.py:31` is `VAULT = Path(__file__).resolve().parent` — it maps **its own** directory and accepts **no target argument** (`--out`, `--inject` only). Therefore the parity test is environment-bound to the real vault. Phase 3 must decide: skip-if-absent, fixture vault, or drop.

**F2 — untrusted path param reaches the filesystem.**
`GET /api/ayllu/doc/:kind/:id` resolves user input into a vault path, directly engaging invariant E.5. On **this branch** there is no containment helper: `writeFirewall.ts` exists only on `origin/feat/s1-registry-projects`. This cycle must re-implement containment or cherry-pick. **Phase 5.5 is mandatory.**

**F3 — no E2E harness.** Phase 6.5 skipped by user approval; coverage moves to the 6.8 runtime smoke.

**F4 — ADR-003 is factually stale and must be amended in Phase 3.**
`docs/arquitectura/adr-003-live-fs-read.md:43-47` states as a **Consequence**:
> "The 16-vs-13 agent question (open #2) is answered here: **agent catalog = 16** files in `<vault>/agents/`"

The vault now holds **23**. The ADR's *rule* survives ("catalog count from `agents/*.md`"); the *number* was a snapshot baked into the decision. Widening `AgentKey` therefore supersedes a recorded ADR consequence — an ADR amendment is a Phase 3 deliverable, not a Phase 4 edit.

**F5 — ADR-005's scope confirms the INPUT section-4 proposal.**
`adr-005:21-33` is entirely about *governance actions*: `ScriptRunner`, `services/governance`, streaming to the S7 output panel, per-action timeout, cancellable. Nothing in its Decision body covers **reads**. Therefore ADR-003 (live fs read) governs here, not ADR-005. Phase 3 still adjudicates formally.

## G. Scope decisions already taken by the user (2026-08-23)

- Pipeline: **Normal**, running 1 · 2 · 2.5 · 3 · 3.9 · 4a→4b · 5 · 5.5 · 6 · 6.8 · 7. **6.5 and 6.7 skipped** (no Playwright harness; no Docker/nginx/CI — `make build` folded into the 6.8 gate).
- **`kuraka.lock` drift is OUT of scope** — follow-up to the vault (root cause: mount `--update` does not rewrite the lock). Record in REQ + RETRO.
- Ola B (per-project governance) and Ola C / S8 (live layer) remain OUT (INPUT section 5).

## H. Gate commands (6 total — two workspaces)

```
npm -w backend  run lint
npm -w backend  run typecheck
npm -w backend  run test
npm -w frontend run lint
npm -w frontend run typecheck
npm -w frontend run test
```

Never piped (T7; the `gate_integrity` hook blocks a piped gate command).
Port collision workaround: `BACKEND_PORT=5184`.

---

## I. The 7 agents with no `--ag-*` token (computed by orchestrator, 0 tokens) `[VERIFICADO]`

Set difference of `<vault>/agents/*.md` stems against `--ag-([A-Za-z0-9-]+):`
captures in `frontend/src/theme/tokens.css`:

```
checkmarx-remediation
deploy-diagnostician
jira-ticket-sync
migration-deployability
pentest-auditor
provider-contract-validator
sentry-resolver
```

These are **exactly the 7 on-demand agents** (the ones outside the 8-phase map;
see the vault CLAUDE.md "On-demand agents"). Two further facts from the same run:

- **Zero orphan tokens** — every one of the 16 existing `--ag-*` tokens matches a
  real agent file. Nothing to prune.
- **`--ag-default` does NOT exist** (`"default" in tokens` → `False`). It must be
  created; it is the fallback that protects agent #24 (user decision Q2).

Total after this cycle: **23 agent tokens + 1 `--ag-default` = 24**.

## J. Phase 1 gate decisions (user, 2026-08-23) — binding on all later phases

| # | Decision |
|---|---|
| Q1 | `AgentKey` → **open `z.string()` + basename regex**. Phase 3 amends `adr-003:43-47`. |
| Q2 | **Authored S12 palette for the 7 above + a mandatory `--ag-default`.** Model tier shows as a badge, never as color. |
| Q3 | **Frontend-computed deterministic lane layout + in-session drag.** `localStorage`/zustand persistence and "Reordenar" are DEFERRED to a follow-up. |
| Q4 | `kuraka.lock` drift **OUT** — vault follow-up. |

## K. Phase 3.9 pre-flight blockers (open — Phase 4 is CLOSED until PF-1 clears)

- **PF-1 (needs user sudo):** `node_modules` root-owned since 2026-08-11 23:24
  (13,950 root entries at repo root, 4 backend, 27 frontend); user is `xmn`
  (uid 501). vitest cannot write `.vite/vitest/results.json` → **both test gates
  exit 1 while every test passes**. `baseline_red` is EMPTY — never attribute
  these reds to a story.
- **PF-2 (routed to story S9-0):** `backend/` has no `eslint.config.js`; ESLint 9
  exits 2 unconditionally. `frontend/eslint.config.js` exists and is the template.

---

## L. `kuraka-map.py` PER-RECORD FIELD SHAPES `[VERIFICADO — real run 2026-08-23]`

> **Why this section exists.** Sections A–K gave only the reference's *top-level*
> keys. Phase 2 therefore had to read the 209-line script itself to write zod
> schemas against real field names, and came in at 1.82× budget. That was a
> digest defect, not agent overspend. **Phase 2.5 and Phase 3 must NOT re-read
> `kuraka-map.py` — everything needed is below.**

Produced by `python3 <vault>/kuraka-map.py` (exit 0) and introspecting the JSON.

### Record shapes

```
agents[]     {id, model, maxTurns, tools, disallowed, memory, skills[], desc, phase, raw}
edges[]      {from, to, label, src}
skills[]     {id, desc, invocable, fork, raw}
skillLinks[] {skill, agent, kind}
commands[]   {id, desc, agents[], skills[], raw}
hooks[]      {id, event, desc}
scripts[]    {id, desc}
rules[]      plain STRINGS, e.g. "16-agent-backup.md"   <-- heterogeneous, not objects
generated    str, e.g. "2026-08-23"
suite        str, e.g. "1.1.0"
```

### Discriminator domains (closed sets, observed)

| Field | Values |
|---|---|
| `edges[].src` | `auto` · `deliv` · `recv` |
| `skillLinks[].kind` | `preloaded` · `uses` |
| `agents[].model` | `fable` · `haiku` · `opus` · `sonnet` |

### Two consequences Phase 3 must adjudicate

1. **`skillLinks` is NOT edge-shaped.** REQ §6.3 recommended reusing
   `AylluEdge`'s `{from,to}`; the reference actually emits
   `{skill, agent, kind}` with a preloaded-vs-uses distinction. Story S9-1 AC 8
   flags this as **UNPARITIED — FOR PHASE 3**. Do not silently coerce one into
   the other; the `kind` distinction carries real meaning (a preloaded skill is
   declared in agent frontmatter; a `uses` link is a body reference).
2. **`edges[].src: "auto"` exists in the reference.** S9-2 scopes auto-trigger
   edges OUT of v1. The reference's 20 edges INCLUDE `auto` ones, so a parity
   comparison must either filter `src === "auto"` on the reference side or
   accept a documented count difference. Phase 3 freezes which.

### Sample records (verbatim, `raw` truncated)

```json
edges[0]      {"from":"story-refiner","to":"architect-reviewer","label":"","src":"recv"}
skillLinks[0] {"skill":"seed-project-conventions","agent":"amauta","kind":"preloaded"}
hooks[0]      {"id":"gate_integrity.py","event":"PreToolUse · Bash","desc":"..."}
agents[0]     {"id":"amauta","model":"opus","maxTurns":120,"tools":"","disallowed":"",
               "memory":"","skills":["seed-project-conventions"],"desc":"...",
               "phase":"once per project, ...","raw":"---\nname: amauta\n..."}
```

Note `tools`, `disallowed`, `memory` come back as **empty strings**, not null and
not arrays, when the agent's frontmatter omits them.

---

## M. `env.vaultRoot` is FROZEN AT IMPORT `[VERIFICADO — runtime probe 2026-08-23]`

Phase 2.5 raised this as an unresolved testability risk. The orchestrator
settled it empirically at 0 subagent tokens. **Phase 3 must not re-derive it.**

`backend/src/config/env.ts:6-9` is a module-level `const`:

```ts
export const env = {
  vaultRoot: path.resolve(process.env.KURAKA_VAULT ?? DEFAULT_VAULT),
  backendPort: Number(process.env.BACKEND_PORT ?? 5174),
} as const;
```

Probe (set env → import → mutate env → re-import → compare):

```
value read at import : /tmp/BEFORE-import
after env mutation   : /tmp/BEFORE-import
DID IT CHANGE?       : false
```

**Consequences — binding on Phase 3's freeze and Phase 4's implementation:**

1. Per-test `process.env.KURAKA_VAULT` mutation is a **no-op**. The 9 planned
   endpoint tests cannot use it. Any plan that assumes they can is wrong.
2. This **elevates S9-2's "`vaultRoot` is an explicit function parameter"** from
   a testability preference to a **hard requirement** — and it must extend to
   the **route layer** (a router factory that accepts `vaultRoot`), not only to
   services and repositories. A route that closes over the frozen `env` import
   is untestable against a fixture vault.
3. It does **not** conflict with ADR-003's live-read rule: the *vault root path*
   is resolved once at boot; the *file contents* are still read fresh per
   request. Those are different things — do not "fix" one by breaking the other.

## N. `packages/contracts` has NO test runner `[VERIFICADO]`

`packages/contracts/package.json` declares only `build` and `typecheck`
scripts, has **zero** vitest dependency, and there are **zero** `*.test.*` files
under `packages/`. So S9-1 cannot carry dedicated unit tests without new
infrastructure; it is verified transitively through S9-2/S9-3 `.parse()` calls
plus the typecheck gate. Side note for the RETRO: the root `npm test` therefore
does not cover the contracts package at all.
