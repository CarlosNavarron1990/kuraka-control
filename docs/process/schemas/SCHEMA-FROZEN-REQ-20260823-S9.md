# SCHEMA-FROZEN — REQ-20260823-S9 (`/ayllu` map, Ola A)

**FROZEN AT 2026-08-23T00:00:00Z — NO CHANGES DURING IMPLEMENTATION**

> **AMENDED 2026-08-24 (A-1):** D5's factory signature is now the object
> form `createAylluRouter({ vaultRoot })` — approved via REQ-20260824-INT
> Q2. Body corrected first per R-ESPEJO; details in §10.

Phase 3 architect review + freeze. Where this document differs from a story's
text, **this document wins** — each divergence is a recorded ruling (D1–D7
below), not an oversight. No database exists (adr-003); the frozen surface is
the zod contract package, the two HTTP endpoints, the containment mechanism,
and the parity-test semantics.

---

## 0. Rulings D1–D7 (binding)

| # | Ruling |
|---|--------|
| **D1** | **TS parse, ADR-003 governs.** The backend parses vault `.md` in TypeScript via the repository layer (live fs read per `adr-003` Decision). ADR-005's Decision body (`adr-005:21-33`) covers governance *actions* only (`ScriptRunner`, streaming, cancellable) and says nothing about reads — confirmed, not extended. `kuraka-map.py` is a read-only reference implementation; **no subprocess in any production request path**. The only spawn anywhere in this cycle is the guarded parity *test* (arg array, `execFileSync`). |
| **D2** | `adr-003:43-47` **amended** (done this phase, body-first per R-ESPEJO): catalog count is the rule "count `agents/*.md` at read time", the baked 16 is removed, `AgentKey` recorded as open string. See `docs/arquitectura/adr-003-live-fs-read.md` §Amendment. |
| **D3** | **`skillLinks` keeps the `kind` distinction.** Frozen as a dedicated `AylluSkillLink { agent, skill, kind }` schema (§2), NOT reshaped into `AylluEdge`. S9-1 AC 8's UNPARITIED row is resolved: INCLUDE, preserved. The frontend receives the field; v1 MAY render both kinds identically (no new S9-3 visual AC — dashed-vs-solid is optional polish, not normative). |
| **D4** | **Parity = projection, frozen in §5.** Id-set equality per collection, count equality, agent-edge set equality against the reference's non-`auto` edges (stronger than the story's subset assertion — the reference carries `src`, so filter it), skillLink pair-set equality. `raw`, `hooks`, `scripts`, `rules`, `generated` are outside the projection; `suite` is compared. Environment-guarded: skip if the real vault OR `python3` is unavailable, and the skip must be visible in test output. |
| **D5** | **Router factory — injection reaches the route layer.** `createAylluRouter(vaultRoot: string): Router`. **[AMENDED 2026-08-24, A-1: signature is now the object form `createAylluRouter({ vaultRoot }: { vaultRoot: string }): Router` — user-approved Q2 of REQ-20260824-INT; see §10]** Confirms the orchestrator's reading: `env.vaultRoot` is frozen at first import (digest §M probe), so per-test env mutation is a no-op and a router that closes over `env` is untestable against a fixture vault. The **only** file that reads `env.vaultRoot` is `backend/src/index.ts` (composition root), which passes it to the factory. Supersedes S9-2 AC 1's "except `backend/src/routes/ayllu.ts`" exemption and rewrites ACs 17–19/21/23 per §4. No ADR-003 conflict: the root *path* resolves once at boot; file *contents* are read fresh per request. |
| **D6** | (a) S9-2 AC 21 mount-line gap **ACCEPTED** — `index.ts` calls `app.listen` at import (`backend/src/index.ts:19-24`), so any boot-in-test binds a port; coverage = reviewer grep + Phase 6.8 smoke; no `index.test.ts`, no `createApp()` refactor. (b) S9-3 AC 8 copy-into-`useState` — **review-only AC**, added to the Phase 5 checklist (§7). (c) S9-0 AC 1 config shape — **review-only AC**, Phase 5 checklist. |
| **D7** | **`AgentCard.tsx` one-line fix AUTHORIZED.** S9-1 removes the type-level protection (open string) in this same cycle, so the hazard is created here — fix it where it is created. `frontend/src/components/AgentCard.tsx` is ADDED to S9-3's authorized file set, `MODIFY (line 26 only)`: `var(--ag-${agentKey})` → `` `var(--ag-${agentKey}, var(--ag-default))` ``. Zero behavior change for defined keys (CSS fallback engages only when the token is undefined — all 6 Showcase keys stay defined); no new test required. |

---

## 1. `AgentKey` (packages/contracts) — FROZEN

```ts
export const AGENT_KEY_PATTERN = /^[a-z0-9_-]+$/;
export const AgentKey = z.string().regex(AGENT_KEY_PATTERN);
export type AgentKey = z.infer<typeof AgentKey>;
```

- Replaces the 16-literal enum at `packages/contracts/src/index.ts:13-31` in
  place; same exported symbol names, plus the new `AGENT_KEY_PATTERN` export
  (S9-2 route + repository reuse this exact constant — never a re-declared
  regex).
- Blast radius re-verified this phase (rule 9): source consumers are exactly
  `frontend/src/components/AgentCard.tsx:1,6` and
  `packages/contracts/src/index.ts:13,31`; 0 runtime call sites; the 6
  `Showcase.tsx` literals are inside the old 16.
- All 65 live vault basenames (23 agents + 28 skills + 14 commands) match
  `^[a-z0-9_-]+$` — verified this phase against the real vault, so the regex
  over-refuses **nothing that exists today**.

## 2. Ayllu zod schemas (packages/contracts) — FROZEN

As written in S9-1 ACs 5–7, 9–13, with **one change** (D3): `skillLinks`.

```ts
export const AylluDocKind = z.enum(["agent", "skill", "command"]);   // app-owned, closed

export const AylluAgent = z.object({
  id: AgentKey,
  model: z.string(),
  maxTurns: z.number().optional(),
  tools: z.string().optional(),        // normalized string, see S9-2 AC 4
  disallowed: z.string().optional(),
  memory: z.string().optional(),
  skills: z.array(z.string()),         // [] when absent, never undefined
  desc: z.string(),
  phase: z.string().optional(),
});

export const AylluEdge = z.object({ from: z.string(), to: z.string() }); // agent relay edges ONLY

// D3 — NEW (replaces S9-1 AC 8/11's `skillLinks: z.array(AylluEdge)`):
export const AylluSkillLink = z.object({
  agent: z.string(),
  skill: z.string(),
  kind: z.enum(["preloaded", "uses"]), // parser-owned classifier output (both emitters), closed enum is correct
});

export const AylluSkill = z.object({
  id: z.string(), desc: z.string(), invocable: z.boolean(), fork: z.boolean(),
});

export const AylluCommand = z.object({
  id: z.string(), desc: z.string(),
  agents: z.array(z.string()), skills: z.array(z.string()),
});

export const AylluMap = z.object({
  generated: z.string(),
  suite: z.string(),
  agents: z.array(AylluAgent),
  edges: z.array(AylluEdge),
  skills: z.array(AylluSkill),
  skillLinks: z.array(AylluSkillLink),   // ← D3
  commands: z.array(AylluCommand),
  empty: z.boolean().optional(),
});

export const AylluDoc = z.object({ kind: AylluDocKind, id: z.string(), raw: z.string() });

export const ERROR_CODE = {
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
  VAULT_UNREADABLE: "VAULT_UNREADABLE",
} as const;
```

- `raw` is ABSENT from every map node — `doc/:kind/:id` is the only carrier.
- `hooks`, `scripts`, `rules` from the reference output: **confirmed excluded**
  from the v1 map.
- S9-1 AC 8's parity table rows stand as the record, with the `skillLinks` row
  now INCLUDE (kind preserved); the `edges[].label`/`edges[].src` JUSTIFIED
  EXCLUDEs stand.

### 2.1 `generated` / `suite` sourcing (gap closed — checklist 15)

No story AC named the mechanism; frozen here:

- `generated` = build date as `YYYY-MM-DD` (`new Date().toISOString().slice(0, 10)`).
- `suite` = trimmed content of `<vaultRoot>/SUITE-VERSION` (read by the
  repository); `""` if the file is missing/unreadable — display metadata,
  never a thrown error.

### 2.2 `skillLinks` production rule (S9-2, gap closed)

One link per `(agent, skill)` pair: `kind: "preloaded"` when the skill appears
in the agent's frontmatter `skills:` list; `kind: "uses"` when it is only a
body backtick reference (via `refs()` against the live skill-id universe).
`preloaded` wins when both hold. Unknown skill names are silently excluded
(same universe rule as AC 11).

## 3. Endpoints — FROZEN

| Route | Handler | Response |
|---|---|---|
| `GET /api/ayllu/map` | `buildAylluMap(vaultRoot)` | 200 `AylluMap` (or 200 + `empty: true`) |
| `GET /api/ayllu/doc/:kind/:id` | `readDoc(vaultRoot, kind, id)` | 200 `AylluDoc` |

Status table (S9-2 AC 20, confirmed) **plus one refinement** (F-3 below):

| Condition | Status | `error.code` |
|---|---|---|
| OK | 200 | — |
| `agents/` dir missing or zero `.md` (vault root EXISTS) | 200 + `empty: true` | — |
| **`vaultRoot` itself missing / not a directory** | **5xx** | `VAULT_UNREADABLE` — a misconfigured `KURAKA_VAULT` must NEVER render as a healthy empty map (E.6 "no silent failure"). This refines S9-2 AC 13: `empty` semantics apply only when the vault root resolves. |
| Invalid `:kind` (enum) / invalid `:id` (regex) | 400 | `BAD_REQUEST` |
| Well-formed, file missing | 404 | `NOT_FOUND` |
| Containment violation (escape/symlink) | 404 | `NOT_FOUND` — never distinguishable from missing |
| Dir unreadable (`EACCES` etc.) | 5xx | `VAULT_UNREADABLE` |

Error envelope: `{ error: { code, message, detail? } }` (`ApiError`,
`packages/contracts/src/index.ts:37-44`). Async route handlers wrap their
`await` in `try/catch` — Express 4 does not catch async rejections.

## 4. Backend design — FROZEN (supersedes S9-2 ACs 1, 17–19, 21, 23 where they differ)

```ts
// repositories/aylluRepository.ts  — the ONLY fs toucher
import fs from "node:fs";            // ← namespace/default import, PINNED (F-2)
export function readDoc(vaultRoot: string, kind: AylluDocKind, id: string): string
// + directory listing per kind (readdirSync withFileTypes, symlink dirents skipped — AC 2)

// services/ayllu-map.ts — pure transform over repository-read contents (no fs, no env)
export async function buildAylluMap(vaultRoot: string): Promise<AylluMap>

// routes/ayllu.ts — D5 factory; reads NEITHER process.env NOR env.vaultRoot
export function createAylluRouter({ vaultRoot }: { vaultRoot: string }): Router   // A-1 (2026-08-24): object form

// index.ts — composition root, the ONLY reader of env.vaultRoot for this feature
app.use("/api", createAylluRouter({ vaultRoot: env.vaultRoot }));   // A-1 object form; one import + this line
```

- Layer discipline confirmed: route → service → repository; `fs` only in the
  repository; typed refusal errors are defined in `aylluRepository.ts` and
  mapped to the envelope in the route.
- AC 23 (rewritten by D5): route tests mount
  `createAylluRouter({ vaultRoot: fixtureRoot })` (A-1) on a throwaway `express()` — still no
  `createApp()` refactor, and now no `process.env` touch either.
- **F-2 pin:** the repository imports `node:fs` as the default/namespace
  object and calls `fs.readFileSync(...)` through it. A named-import binding
  (`import { readFileSync }`) would make `vi.spyOn(fs, "readFileSync")`
  silently non-intercepting and the battery's "never read" assertions
  vacuously green. S2.36 (happy path asserts the SAME spy fires exactly once)
  is the mandatory positive control proving interception works (R-CONTROL).

### 4.1 Containment mechanism (`readDoc`) — FROZEN VERBATIM from S9-2 AC 15 (7 steps)

Empirically executed this phase (E1) — probe at
`scratchpad/probe/containment-probe.mjs`, run 2026-08-23, all vectors behaving
exactly as specified, **including under macOS `/tmp`→`/private/tmp` aliasing**
(both sides of the parent-equality check are `realpathSync`'d, so an
unresolved `vaultRoot` alias does not false-refuse the happy path):

| Vector | Observed refusal point |
|---|---|
| happy path | read OK (`readFileSync` reached) |
| missing id | step 4 `ENOENT` → 404 |
| symlink → outside vault | step 5 parent mismatch → 404 |
| symlink → other kind dir inside vault | step 5 parent mismatch → 404 |
| symlink → same dir | step 6 `lstat` → 404 |
| bad `:kind` | step 1 → 400 |
| `..` | step 2 regex → 400 |

## 5. Parity test — FROZEN SEMANTICS (D4; supersedes S9-2 AC 24 where stronger)

`backend/tests/ayllu-parity.test.ts`, guarded:
`it.skipIf(!fs.existsSync(realVaultRoot) || !pythonAvailable)` — where
`pythonAvailable` is probed once (e.g. `execFileSync("python3", ["--version"])`
in try/catch). The skip reason MUST appear in test output (coverage gate
already requires confirming skips are visible, never silently absent).

Compare `buildAylluMap(realVaultRoot)` (TS) against
`execFileSync("python3", [mapScript])` JSON (reference; arg array, never a
shell string):

| Assertion | Exact semantics |
|---|---|
| Agent ids | set equality |
| Skill ids / command ids | set equality |
| Counts | `agents.length` / `skills.length` / `commands.length` equal — never hardcoding 23/28/14 |
| Agent edges | TS `{from,to}` pair set **equals** reference pair set **filtered to `src !== "auto"`**, both sides symmetric-deduped + self-loops dropped (S9-2 AC 8's dedup applied to the reference side too). Equality-after-filter, not subset — subset would pass on an empty TS edge set. |
| skillLinks | `(agent, skill)` pair-set equality; for pairs where the reference emits exactly one link, `kind` equality too (where it emits both kinds for one pair, TS's `preloaded`-wins rule is the accepted projection) |
| `suite` | equality (both read `SUITE-VERSION`) |
| `generated`, `raw`, `hooks`, `scripts`, `rules`, `edges[].label/src` | OUTSIDE the projection — never compared |

The `toFromToPairs`-style projection helpers stay isolated in the parity test
file (test plan §E design, confirmed).

## 6. Frontend tokens + fallback — FROZEN

- `tokens.css`: +8 lines exactly (7 authored `--ag-*` from S9-3 AC 1's table +
  `--ag-default: var(--text-3)`); post-change `grep -c -- "--ag-"` = **24**
  (pre-change 16 re-verified this phase; `--ag-default` absent today —
  positive control: the same grep finds the 16 existing tokens).
- `GraphNode.tsx` AND (D7) `AgentCard.tsx:26` use
  `` var(--ag-${agentKey}, var(--ag-default)) `` — the fallback form is the
  only one CSS resolves for an unknown key (S9-3 AC 4).
- Layout: `computeLayout` pure + lane rules per S9-3 AC 6–7; output copied
  into `useState`, drag mutates component state only (AC 8 — review-only,
  D6b).

## 7. Authorized file sets — FROZEN (deltas only; otherwise as the stories list)

| Story | Delta |
|---|---|
| S9-0 | none (confirmed: `globals@14.0.0` is already hoisted at `node_modules/globals` — AC 3's pin verified this phase, so PF-1's install block does not block S9-0) |
| S9-1 | none (single file, confirmed) |
| S9-2 | none in membership; ACs 1/17–19/21/23 read per §4 (factory). `supertest` + `@types/supertest` stay authorized but **cannot install until PF-1 clears** — see §8 sequencing |
| S9-3 | **+ `frontend/src/components/AgentCard.tsx` — MODIFY (line 26 only, D7)**. `Showcase.tsx` stays OFF the set |

Sequencing confirmed: S9-0 → S9-1 → S9-2 → S9-3, gates green between stories
(T6). The contract lands before any consumer; S9-3's unit tests need only
S9-1's types.

**Phase 5 review-only checklist (D6):** (1) `index.ts` diff is exactly one
import + one mount line; (2) `Ayllu.tsx` does `useState(() => computeLayout(map))`
(or equivalent copy) and only ever `setPositions` — never mutates the
`computeLayout` return; (3) `backend/eslint.config.js` structurally mirrors
the frontend config with the two declared differences; (4) repository imports
`node:fs` as a namespace/default object (F-2).

## 8. PF-1 de-risking (explicit, as asked)

**The security-critical containment battery is fully exercisable without
`supertest` and without any `npm install`.** S2.1–S2.36 (40 of 49 backend
tests, including all 12 refusal vectors + 3 happy paths) call
`buildAylluMap`/`readDoc` directly against `fs.mkdtempSync` fixture vaults —
no HTTP layer, no new dependency, no `process.env` mutation (D5 makes even the
route layer injectable, but the battery does not need routes at all). Only
S2.37–S2.42 (9 endpoint tests) wait on PF-1's `sudo chown` + `supertest`
install. Phase 4/6 sequence: containment battery first; HTTP wiring tests
when PF-1 clears. (Running the full suite still false-reds on the vitest
results-cache EACCES until PF-1 clears — `baseline_red` is empty; use
isolated name-filtered runs per the test plan's guard table.)

## 9. Named invariants + attack/property table (Empirical Freeze output)

| # | Invariant | Where enforced |
|---|---|---|
| I-1 | No path from user input to fs without the 7-step containment | `backend/src/repositories/aylluRepository.ts` `readDoc` (steps 1–7, §4.1) + route-level zod duplicate (`routes/ayllu.ts`, defense-in-depth, AC 19) |
| I-2 | Containment refusal indistinguishable from 404 | route error mapping (`routes/ayllu.ts`, AC 20 table §3) |
| I-3 | Symlink never listed as a node, never served as a doc | listing: `aylluRepository.ts` dirent filter (AC 2); doc: steps 5–6 (§4.1, probed) |
| I-4 | `raw` never leaves via the map | `AylluAgent`/`AylluSkill`/`AylluCommand` schemas (no `raw` field) + S9-2 AC 14 serialization test |
| I-5 | No count baked anywhere (23/28/14) | `AgentKey` open string (§1), fixture-relative test assertions, coverage-gate grep (test plan) — and now `adr-003` Amendment |
| I-6 | Read-only cycle: no `fs.write*`/`mkdir`/`rm` in any production path; only spawn = guarded parity TEST via arg-array `execFileSync` | S9-2 scope + Phase 5/5.5 diff check |
| I-7 | `env.vaultRoot` read in exactly one place (`backend/src/index.ts`) | D5 factory design (§4); Phase 5 grep: `grep -rn "env.vaultRoot" backend/src` → 2 hits max (existing `index.ts:22` log line + the mount line) |
| I-8 | Misconfigured vault root is loud (5xx), empty catalog is calm (200 + `empty`) | §3 refinement, `ayllu-map.ts` + route mapping |
| I-9 | Every guard/never-happens test has a positive control and passes in isolation | S2.36 (spy control), test plan's Green-test-integrity table |
| I-10 | LOC caps (400/50): all ALTERed files land far under cap (contracts 77→~170; index.ts 24→26; App.tsx 75→~80; tokens.css 73→81; AgentCard 49→49). `Ayllu.tsx` (new, L-story) must stay ≤400 — split into the already-planned `components/graph/*` if it approaches the cap | Phase 5 measures; extraction plan named in S9-3 tech notes |

---

## 10. Amendment A-1 — D5 factory signature → object form (2026-08-24)

Recorded by the Phase 3 architect review of **REQ-20260824-INT-s1-s9**
(branch-integration cycle), per rule 19 R-ESPEJO: every body occurrence above
was corrected FIRST (D5 ruling row, §4 signature, §4 mount line, AC 23), this
section second, the header notice last.

- **What changes:** `createAylluRouter(vaultRoot: string)` (positional, as
  originally frozen by D5) becomes `createAylluRouter({ vaultRoot }: { vaultRoot: string })`.
- **What does NOT change:** everything else in D5 stands — injection reaches
  the route layer, the route reads neither `process.env` nor `env.vaultRoot`,
  the composition root passes the value in. The amendment is signature *shape*
  only; the HTTP contract is untouched.
- **Why:** at branch convergence, S1–S5c's independently-converged factories
  (`createProjectsRouter({ vaultRoot })`, `createTriageRouter({ vaultRoot })`)
  make the object form the majority (2 of 3) and the extensible one. Leaving
  both shapes fossilizes two patterns. User approved unifying now (REQ
  §10 Q2) rather than deferring to FU-5.
- **Blast radius (verified 2026-08-24):** exactly 3 files —
  `backend/src/routes/ayllu.ts:22` (signature), `backend/src/index.ts`
  (call site; lands inside `createApp` post-merge), and
  `backend/tests/ayllu-routes.test.ts:5,58` (doc comment + 1 call).
  `grep -rn "createAylluRouter(" backend` on the pre-merge tree → those and
  only those.
- **Authority:** SCHEMA-FROZEN-REQ-20260824-INT.md (the integration freeze)
  carries the binding merged design; this amendment keeps THIS document from
  contradicting it (a header saying one thing over a body implementing another
  is the exact failure R-ESPEJO exists to prevent).

---

**FROZEN AT 2026-08-23 — NO CHANGES DURING IMPLEMENTATION.**
Any Phase 4 deviation from this document is flagged back to the orchestrator,
never silently absorbed.
