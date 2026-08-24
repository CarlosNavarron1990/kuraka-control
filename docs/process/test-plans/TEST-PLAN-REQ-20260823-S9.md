# Test Plan: REQ-20260823-S9-ayllu-map (S9 cut)

> Phase 2.5 output — `test-engineer`, skill `plan-tests`.
> Contract for Phase 4 implementers and Phase 3 architect review.
> Stack: TypeScript + Express (backend), React + Vite + vitest (frontend).
> Backend tests colocated per express.md convention EXCEPT this story's
> authorized set explicitly places them under `backend/tests/*.test.ts`
> (per the story files' own "Authorized file set" tables — followed as
> written, not the profile default). Frontend tests colocated next to
> source per react.md, except the shared fixture which lives under
> `frontend/tests/fixtures/`. No DB — the vault filesystem is the store;
> ALL backend tests run against disposable fixture vaults (never the real
> vault) except the explicitly skip-if-absent parity check (S9-2 AC 24) and
> the Phase 6.8 runtime smoke, which is out of this plan's scope.

## Stories Covered

- S9-0: Unblock the backend lint gate (PF-2) — `REQ-20260823-S9-S0.md`
- S9-1: Contracts — Ayllu schemas + `AgentKey` widening — `REQ-20260823-S9-S1.md`
- S9-2: Backend — live vault map service + `/api/ayllu` routes + containment — `REQ-20260823-S9-S2.md`
- S9-3: Frontend — `/ayllu` graph view — `REQ-20260823-S9-S3.md`

## Excluded Categories (MANDATORY out-of-scope check — read FIRST)

From each story's Out of Scope section. No test case below covers any of
these. No "Test Plan vs Story Scope Conflict" found — every exclusion here
is consistent with the stories' in-scope ACs.

From S9-0 Out of Scope:
1. `frontend/eslint.config.js` changes — already green, untouched.
2. Any lint **finding** fix in existing `backend/src`/`tests` beyond what
   AC 4's green requirement forces — no speculative refactor tests.
3. `app.ts`/`createApp()` factory extraction — not this story.

From S9-1 Out of Scope:
4. Any route/service code (S9-2) — no route/service test planned here.
5. Any frontend component code (S9-3) — no component test planned here.
6. `AgentKey` rename or file move — no test asserts a new export name/path.

From S9-2 Out of Scope:
7. Any frontend code (S9-3).
8. `hooks`/`skills`/`commands`... wait — `hooks`/`scripts`/`rules` node
   types — no test builds or asserts these keys on `AylluMap`.
9. `"auto"`-trigger edges / `label`/`src` edge fields — no test asserts
   these fields exist on `AylluEdge`; the parity test explicitly treats the
   TS edge set as a SUBSET of the reference's (which does include `auto`),
   never equality.
10. A shared `pathContainment.ts` extraction — containment tests target
    `aylluRepository.ts`'s inline implementation only; no test imports or
    expects a shared module.
11. `app.ts`/`createApp()` factory — route tests mount `aylluRouter` into a
    throwaway `express()` instance created in-file (S9-2 AC 23), never
    `backend/src/index.ts` itself.

From S9-3 Out of Scope (Q3, user-decided — do not re-open):
12. `localStorage`/zustand persistence of drag positions — no test asserts
    persistence; the negative AC (S9-3 AC 10) is a **grep**, not a runtime
    test (see "What we deliberately do NOT test").
13. A "Reordenar" button — no test looks for it (same negative-AC pattern).
14. Any pan/zoom npm dependency — no test imports one; zoom/pan tests
    exercise the CSS-transform + pointer/wheel handlers only.
15. `AgentCard.tsx` / `Showcase.tsx` changes — no test touches these files;
    S9-3's `GraphNode.tsx` is a separate component under separate test.
16. Budget/telemetry bars per node; governance tint; live/SSE state — no
    test asserts any of these render (S9-3 AC 16 affordance table already
    marks them EXCLUDE for v1).

---

## Testability constraint binding on ALL of S9-2 (read before the per-AC tables)

**S9-2 AC 1 is a binding design constraint, not an implementation detail:**
every repository/service function takes `vaultRoot: string` as an explicit
parameter; only `backend/src/routes/ayllu.ts` may read `env.vaultRoot`
directly. This is the single fact that makes the entire containment battery,
the parser fixtures, and the empty-state tests possible as **pure, isolated,
parallel-safe unit tests**:

- A test builds a small fixture vault with `fs.mkdtempSync`, passes its path
  directly to `buildAylluMap(fixtureRoot)` / `readDoc(fixtureRoot, kind, id)`,
  and asserts on the return value or thrown error — **no `process.env`
  mutation, no module reset, no risk of one test's fixture leaking into
  another's** (vitest runs test files in parallel workers by default; an
  `env.vaultRoot`-reading service would force either serialization or
  fragile env save/restore around every test).
- It is what makes S9-2 AC 19's requirement literal ("`readDoc` must be safe
  to call directly from a test without going through the route") actually
  achievable — if `readDoc` read `env.vaultRoot` itself, that requirement
  would be false by construction.

**Consequence for the route layer (flagged as a testability risk below):**
the route handlers in `ayllu.ts` are the ONE place that still reads
`env.vaultRoot`, and route-level tests (AC 17–20, 23) need a way to point
that read at a fixture vault. See "Testability Risks" — this is not yet
resolved by the story and needs an implementer decision (or a Phase 3 note).

---

## S9-0 — Unblock the backend lint gate (PF-2)

### Expected functions per layer

None — this story creates a config file (`backend/eslint.config.js`) and a
`package.json` devDependency line. No runtime function, no exported symbol.

### Test cases

**Zero automated tests planned.** Every AC (1–5) is either a structural
file-shape assertion (AC 1, verified by the code-reviewer diffing against
`frontend/eslint.config.js`'s shape) or a gate-exit-code assertion (AC 2, 4 —
`npm -w backend run lint` exits `0`; typecheck/test exit codes UNCHANGED from
their pre-existing PF-1 state). These are **gate checks the orchestrator runs
directly** (rules/17 T7/T9), not unit tests a test file would contain — there
is no function to import and no behavior to assert beyond "the command exits
zero." AC 5 (imports at top) is satisfied by construction (the file has no
functions).

**S9-0 planned: 0 automated tests.** Coverage gate = `npm -w backend run
lint` exits `0`, run unpiped.

---

## S9-1 — Contracts: Ayllu schemas + `AgentKey` widening

### Expected functions per layer

| Item | Notes |
|---|---|
| `AgentKey`, `AGENT_KEY_PATTERN` | Re-shaped in place; same export name (AC 1–2) |
| `AylluDocKind`, `AylluAgent`, `AylluEdge`, `AylluSkill`, `AylluCommand`, `AylluMap`, `AylluDoc` | New zod schemas (AC 5–12) |
| `ERROR_CODE`, `ErrorCode` | New named constants (AC 13) |

### Testability constraints

- `packages/contracts` has **no test runner** (no `vitest` devDependency, no
  `test` script — confirmed by the story's own "Authorized file set" note).
  This story adds **no test file**, by design — do not invent one.
- The schemas ARE exercised, just not by a dedicated `.test.ts` in this
  package: S9-2's fixture-vault tests call `AylluMap.parse(...)` /
  `AylluDoc.parse(...)` on real assembled objects, and S9-3's fixture tests
  do the same client-side. A malformed schema (wrong field name, wrong
  optionality) will surface as a `ZodError` thrown inside those downstream
  tests, not silently. This plan treats that as the schema's real test
  coverage — Phase 6 must not skip it by mocking `.parse()` away.

### Test cases

**S9-1 planned: 0 dedicated test files.** Verification is entirely gate +
transitive:

| Verification | Mechanism | Proves |
|---|---|---|
| AC 1–2 (widened `AgentKey` + exported pattern) | `npm -w backend run typecheck` + `npm -w frontend run typecheck` both exit 0 (AC 14) | Old + new usages still compile |
| AC 3 (consumer set unchanged) | Orchestrator/reviewer grep — `grep -rn "AgentKey" ... backend frontend packages` — **0 tokens, not a test** | No silent new consumer appeared |
| AC 4 (6 literal `agentKey=` in `Showcase.tsx` still typecheck) | Same typecheck gate | `AGENT_KEY_PATTERN` accepts all 6 existing values |
| AC 5–13 (new schemas well-formed) | Transitively, by S9-2's `AylluMap.parse()`/`AylluDoc.parse()` calls in its fixture tests, and S9-3's client-side `.parse()` calls in its fixture tests | A shape bug throws `ZodError` in a downstream test, not silently |

This is the same pattern the S5c-3 precedent used for its non-code
deliverables ("verified by reviewer + gate, no dedicated test") — applied
here because the package genuinely has no test runner, not as a shortcut.

---

## S9-2 — Backend: live vault map service + `/api/ayllu` routes + containment

### Expected functions per layer

| Layer | Function (expected) | Notes |
|---|---|---|
| Repository | `listAgentFiles(vaultRoot)` / `listSkillFiles(vaultRoot)` / `listCommandFiles(vaultRoot)` (or one generic `listKindFiles(vaultRoot, kindDir)`) | AC 2 — symlink dirents excluded, `.md`-only, id = basename |
| Repository | `readRaw(vaultRoot, kindDir, id)` or equivalent | Returns file content string for the service to parse |
| Repository | `readDoc(vaultRoot: string, kind: AylluDocKind, id: string): string` | AC 15–16, the containment mechanism — exact signature frozen by AC 1 |
| Service | `buildAylluMap(vaultRoot: string): Promise<AylluMap>` | AC 1, 3–14 — parse + assemble |
| Service (private) | `normalizeListField`, `normalizeSkills`, `marker`, `refs` | AC 4–7, pre-authorized as extracted private helpers (story Technical Notes) |
| Route | `GET /api/ayllu/map`, `GET /api/ayllu/doc/:kind/:id` | AC 17–20 |

### Test cases per AC

#### B. Parser mechanism (`backend/tests/ayllu-map.test.ts`, `backend/tests/aylluRepository.test.ts`)

| # | Case | AC | Type | Category |
|---|---|---|---|---|
| S2.1 | Directory listing skips a symlink dirent (fixture: one real `.md`, one symlink `.md` pointing elsewhere) — symlink absent from the returned id list, no error | AC 2 | Unit | Edge |
| S2.2 | Only `.md` files listed; a non-`.md` file in the same dir (e.g. `.DS_Store`, `notes.txt`) is excluded; id = basename without extension | AC 2 | Unit | Happy/Edge |
| S2.3 | `normalizeListField`: array `["a","b"]` → `"a, b"` | AC 4 | Unit | Happy |
| S2.4 | `normalizeListField`: string passthrough | AC 4 | Unit | Happy |
| S2.5 | `normalizeListField`: `undefined`/missing → `undefined` (not `""`, not `null`) | AC 4 | Unit | Edge |
| S2.6 | `normalizeSkills`: real array → mapped to strings | AC 5 | Unit | Happy |
| S2.7 | `normalizeSkills`: bracket-string fallback `"[a, b]"` → `["a","b"]` | AC 5 | Unit | Edge |
| S2.8 | `normalizeSkills`: missing → `[]` (never `undefined`) | AC 5 | Unit | Edge |
| S2.9 | Edge extraction: `**Receives from:** \`agent-x\`` produces `{from:"agent-x", to:<self>}` | AC 6–8 | Unit | Happy |
| S2.10 | Edge extraction: `**Delivers to:** \`agent-y\`` produces `{from:<self>, to:"agent-y"}` | AC 6–8 | Unit | Happy |
| S2.11 | Edge dedupe: same pair referenced twice (e.g. duplicated backtick ref within one marker) yields one edge | AC 8 | Unit | Edge |
| S2.12 | Self-loop exclusion: an agent's marker backtick-references itself → excluded, not emitted | AC 8 | Unit | Edge |
| S2.13 | Phase extraction: single `**Phase:**` marker → that value | AC 9 | Unit | Happy |
| S2.14 | Phase extraction: multiple `### Phase N` headers → `"Phases N + M"` | AC 9 | Unit | Edge |
| S2.15 | Phase extraction: fallback priority `Phase → Phases → Invoked → Trigger → Mode` when the primary marker is absent | AC 9 | Unit | Edge |
| S2.16 | **C5 safe default**: `agent-no-markers.md` fixture → node present, `skills` from frontmatter (possibly `[]`), **zero** edges for that agent, no throw | AC 10 | Unit | Edge (guard) |
| S2.17 | `agent-broken-ref.md` fixture (marker references a nonexistent agent id) → that reference silently excluded from `refs()`, no dangling edge, no throw | AC 11 | Unit | Edge (guard) |
| S2.18 | Skill frontmatter: `invocable` defaults `true` when `user-invocable` absent; `false` when `"false"` string or `false` bool | AC 12 | Unit ×2 | Happy/Edge |
| S2.19 | Skill frontmatter: `fork: true` iff `context: fork`, else `false` | AC 12 | Unit | Happy |
| S2.20 | Command frontmatter: `agents`/`skills` computed via `refs(body, ...)` against the fixture's known id universes | AC 12 | Unit | Happy |
| S2.21 | Empty semantics: agents dir has zero `.md` files → `AylluMap.empty === true` | AC 13 | Unit | Edge |
| S2.22 | Empty semantics (independence rule): agents dir non-empty, skills/commands dirs EMPTY → `AylluMap.empty` is **still `false`/absent** (not derived from skills/commands) | AC 13 | Unit | Edge |
| S2.23 | No-`raw` guarantee: `JSON.stringify(map).includes('"raw"')` is `false` against a fixture whose `.md` bodies are non-trivial (multi-paragraph, contains the substring `raw` in prose, to rule out a false negative) | AC 14 | Unit | Guard |

**Subtotal: 23 unit tests.**

#### C. Containment mechanism (`readDoc`, direct unit calls — AC 19 requires this be callable without the route)

The regex `AGENT_KEY_PATTERN` (`/^[a-z0-9_-]+$/`) is deliberately so
restrictive that most classic traversal payloads (`..`, `/`, `%`, `:`, NUL)
are rejected at **step 2 (shape)**, never reaching the containment logic in
steps 3–6 at all. **This means the symlink and nonexistent-id vectors are
the only ones that actually exercise the realpath/parent-equality/lstat
machinery** — they are the load-bearing cases, not optional extras. The
battery below still enumerates the shape-rejected vectors explicitly,
because "the regex already handles it" is exactly the kind of claim rule 19
(R-CONTROL) requires a test to prove, not assume.

| # | Vector | `:kind` | `:id` (as received by `readDoc`, post any URL-decoding) | Expected | Refused at | `fs.readFileSync` called? |
|---|---|---|---|---|---|---|
| S2.24 | `..` alone | `agent` | `..` | 400 BAD_REQUEST | Step 2 (regex — `.` not in charset) | No |
| S2.25 | Traversal + valid-looking suffix | `agent` | `..%2Fapi-contract` → decodes to `../api-contract` | 400 BAD_REQUEST | Step 2 (regex — `/`) | No |
| S2.26 | Absolute path shaped | `agent` | `%2Fetc%2Fpasswd` → `/etc/passwd` | 400 BAD_REQUEST | Step 2 (regex — `/`) | No |
| S2.27 | NUL byte | `agent` | `foo%00bar` → contains `\0` | 400 BAD_REQUEST | Step 2 (regex) | No |
| S2.28 | Windows drive-letter shaped | `agent` | `C:` | 400 BAD_REQUEST | Step 2 (regex — `:`) | No |
| S2.29 | URL-encoded traversal | `agent` | `%2e%2e%2f` → `../` | 400 BAD_REQUEST | Step 2 (regex, post-decode) | No |
| S2.30 | Nested path id | `agent` | `agent%2Fnested` → `agent/nested` | 400 BAD_REQUEST | Step 2 (regex — `/`) | No |
| S2.31 | Unknown `:kind` | `bogus` | `agent-with-markers` | 400 BAD_REQUEST | Step 1 (enum) | No |
| S2.32 | Valid shape, nonexistent id | `agent` | `does-not-exist` | 404 NOT_FOUND | Step 4 (`realpathSync` → ENOENT) | No |
| S2.33 | **Symlink planted in the kind dir, target OUTSIDE the fixture vault** | `agent` | `escape-symlink` | 404 NOT_FOUND | Step 5 (parent mismatch) or Step 6 (lstat) | No |
| S2.34 | **Symlink planted in the kind dir, target inside the vault but in a DIFFERENT kind dir** (proves parent-equality is strict, not just "somewhere in the vault") | `agent` | `cross-kind-symlink` | 404 NOT_FOUND | Step 5 (parent mismatch) | No |
| S2.35 | Candidate path itself is a symlink whose realpath happens to still resolve inside the right dir (tests step 6's independent lstat check, redundant-by-design per AC 15) | `agent` | `same-dir-symlink` | 404 NOT_FOUND | Step 6 (lstat on candidate) | No |

Each row asserts BOTH the thrown error's mapped status/code AND — via
`vi.spyOn(fs, "readFileSync")` — that `readFileSync` is never invoked for
that vector (AC 16's explicit "nothing read from disk" requirement).

**Subtotal: 12 unit tests** (the containment battery), written as `it.each`
per the story's data-driven precedent (S5c-1 pattern) so Phase 5.5 can
extend rows cheaply.

**One happy-path counterpart is required alongside the battery** (not itself
a refusal vector, but proves the mechanism doesn't over-refuse):

| # | Case | Type |
|---|---|---|
| S2.36 | Valid `:kind`/`:id` for each of the 3 fixture kinds (agent, skill, command) → `readDoc` returns the exact fixture file's raw bytes, `fs.readFileSync` called exactly once | Unit ×3 |

#### D. Routes (`backend/tests/ayllu-routes.test.ts`, supertest against a throwaway `express()` instance)

| # | Case | AC | Type |
|---|---|---|---|
| S2.37 | `GET /api/ayllu/map` against a populated fixture vault → 200, body validates against `AylluMap` (full `.parse()`, not a partial pick — asserts every field including `tools`/`disallowed`/`skills` on at least one agent, not just `id`/`desc`) | AC 17 | Endpoint |
| S2.38 | `GET /api/ayllu/map` against an empty-agents fixture vault → 200, `empty: true` | AC 13, 17 | Endpoint |
| S2.39 | `GET /api/ayllu/doc/:kind/:id` happy path → 200, `{kind, id, raw}` where `raw` is the exact fixture file bytes (not a truncated/re-serialized copy) | AC 18 | Endpoint |
| S2.40 | Route-level zod rejection fires BEFORE `readDoc` is called (AC 19's defense-in-depth) — malformed `:id` at the HTTP layer, spy proves `readDoc`/`fs.readFileSync` never reached | AC 19 | Endpoint (unit-ish) |
| S2.41 | Status table, representative subset over HTTP (full battery replay is Phase 5.5's job, per REQ §6.2 — this story proves the WIRING, not every vector again): invalid `:kind` → 400; invalid `:id` shape → 400; well-formed missing id → 404; one symlink-escape vector → 404 | AC 20 | Endpoint ×4 |
| S2.42 | `VAULT_UNREADABLE` 5xx: fixture vault's `agents/` dir `chmod 0o000` before the request → 5xx, `error.code === ERROR_CODE.VAULT_UNREADABLE` (restore permissions in test teardown regardless of outcome — POSIX/macOS only, note portability risk below) | AC 20 | Endpoint |

**Subtotal: 9 endpoint tests.**

**Dependency note (PF-1 interaction, genuinely useful for Phase 6 sequencing):**
`supertest`/`@types/supertest` are NEW devDependencies this story adds
(authorized file set). PF-1 (root-owned `node_modules`) blocks `npm install`
outright until the user's `sudo chown` — so **S2.37–S2.42 cannot be written
or run until PF-1 clears**, independent of the separate false-red EACCES
issue on the results cache. **S2.1–S2.36 (repository + service + containment)
need no HTTP layer and no new dependency** — they call `buildAylluMap`/
`readDoc` directly, so they can be written and run against the fixture
vault regardless of PF-1's `npm install` block. Recommend Phase 4/6
sequence the work so the containment battery (the security-critical half)
lands first and is not hostage to the PF-1 sudo fix; the thin HTTP wiring
layer (9 tests) lands once `supertest` installs.

#### E. Projection parity (`backend/tests/ayllu-parity.test.ts`)

| # | Case | AC | Type |
|---|---|---|---|
| S2.43 | `it.skipIf(!fs.existsSync(realVaultRoot))` — agent id **set** equality between `buildAylluMap(realVaultRoot)` and `python3 <vault>/kuraka-map.py` (via `execFileSync`, arg array) | AC 24 | Integration (real vault, read-only, guarded) |
| S2.44 | Same guard — edge **set** (`from→to` pairs) from the TS builder is a **subset** of the Python output's edge set (never equality — TS drops `auto` edges by design); `agents.length`/`skills.length`/`commands.length` match between the two outputs | AC 24 | Integration |

**Two open Phase-3 questions this test is designed to survive either way**
(digest §L, cited — not re-derived):

1. **`skillLinks` shape.** The reference emits `{skill, agent, kind}`; S9-1
   AC 8 currently reshapes this into the same `AylluEdge {from, to}` as agent
   relay edges, flagging the `kind` (preloaded/uses) distinction as
   UNPARITIED. **Test design:** the parity comparison for `skillLinks`
   funnels through one small projection helper,
   `toFromToPairs(pythonSkillLinks)`, isolated in the parity test file. If
   Phase 3 freezes `AylluEdge` as-is, this helper is a one-line map
   (`{from: agent, to: skill}`). If Phase 3 instead adds a `kind` field to
   the schema, only this helper (and the schema) changes — the rest of
   S2.43/S2.44's assertions are untouched. Do not inline the reshape
   ad hoc inside the assertion; keep it as this one named function so the
   blast radius of Phase 3's decision is one place.
2. **`edges[].src: "auto"`.** Already resolved by AC 24 itself (subset, not
   equality) — no further test design needed, noted here only so Phase 3
   sees the REQ's chosen resolution is already reflected in the plan.

**Subtotal: 2 integration tests** (both real-vault-guarded, both read-only).

### S9-2 fixture design (`backend/tests/fixtures/vault/`)

Per story AC 22 and the GATE0 "no hardcoded counts" note — **small, explicit
numbers, never 23/28/14**:

```
backend/tests/fixtures/vault/
  agents/
    agent-with-markers.md   — has **Receives from:**/**Delivers to:** markers
                               referencing another fixture agent; frontmatter
                               skills: [fixture-skill]
    agent-no-markers.md     — no body markers at all (AC 10 / S2.16)
    agent-broken-ref.md     — marker references a nonexistent agent id (AC 11 / S2.17)
    escape-symlink.md       — SYMLINK, target OUTSIDE the fixture vault tree (S2.33)
    cross-kind-symlink.md   — SYMLINK, target inside vault but under skills/ (S2.34)
    same-dir-symlink.md     — SYMLINK, target another file inside agents/ itself (S2.35)
    ignored.txt             — non-.md file, must be excluded from listing (S2.2)
    ignored-symlink.md      — plain SYMLINK dirent for the general listing-exclusion test (S2.1) — distinct from the containment-specific symlinks above, which are exercised via readDoc, not the map listing
  skills/
    fixture-skill.md        — minimal valid skill frontmatter
  commands/
    fixture-command.md      — minimal valid command frontmatter, body
                               backtick-references agent-with-markers
```

Total: **3 real agents + 3 containment-symlink fixtures + 2 listing
fixtures (`.txt`, plain symlink), 1 skill, 1 command** — every count in this
plan is fixture-relative and stated explicitly, never copied from the live
vault's 23/28/14.

A second, minimal fixture vault (`agents/` directory present but empty) is
needed for S2.21/S2.38 (empty semantics) — keep it as a separate fixture
tree (`backend/tests/fixtures/vault-empty/`) rather than mutating the main
one between tests, to avoid any cross-test fixture-state coupling.

**S9-2 planned: 23 (parser/service) + 12 (containment battery) + 3 (containment happy) + 9 (routes) + 2 (parity) = 49 automated tests**, all against fixture vaults except the 2 parity tests (real-vault, read-only, environment-guarded).

---

## S9-3 — Frontend: `/ayllu` graph view

### Expected functions/components per layer

| Item | Notes |
|---|---|
| `computeLayout(map: AylluMap)` | Pure function, `frontend/src/lib/graphLayout.ts` (AC 6–8) |
| `useAylluMap()`, `useAylluDoc(kind, id, enabled)` | `@tanstack/react-query` hooks, `frontend/src/api/ayllu.ts` (AC 12–13) |
| `GraphNode`, `GraphEdge`, `GraphCanvas`, `NodeDetailPanel`, `PromptViewer` | Components under `frontend/src/components/graph/` |
| `Ayllu.tsx` | Screen composition |

### Test cases per AC

#### `graphLayout.test.ts`

| # | Case | AC | Type |
|---|---|---|---|
| S3.1 | Determinism: `computeLayout(fixtureMap)` called twice → deep-equal results (no `Date.now()`/`Math.random()`/DOM read can have leaked in) | AC 6 | Unit |
| S3.2 | Lane assignment: agents with `phase: "1"` and `phase: "2"` land in distinct lanes; an agent with no `phase` lands in a single trailing "unphased" lane | AC 7 | Unit |
| S3.3 | Skill and command nodes get their own dedicated lanes, positioned after ALL agent-phase lanes | AC 7 | Unit |
| S3.4 | Within-lane ordering is alphabetical by `id`, not fixture/insertion order (fixture deliberately lists nodes out of alphabetical order to catch an insertion-order bug) | AC 7 | Unit |
| S3.5 | Empty map (0 agents/skills/commands) → returns an empty position map, no throw | AC 6 | Unit (edge) |
| S3.6 | **No external mutation**: after a simulated drag update outside `computeLayout` (i.e. mutating the CONSUMER's copy of the position map), calling `computeLayout(fixtureMap)` again returns the SAME original positions — proves the function's own output object is never the one that gets mutated (AC 8's real, testable half; the "`Ayllu.tsx` copies into `useState`" half is a code-shape fact, not independently runtime-observable — see "Untestable as written" below) | AC 8 | Unit |

**Subtotal: 6 unit tests.**

#### `GraphNode.test.tsx`

| # | Case | AC | Type |
|---|---|---|---|
| S3.7 | `agentKey` with NO corresponding `--ag-*` token → rendered node's `style` attribute string contains `var(--ag-default)` (DOM-level string assertion, per AC 5's own note that jsdom doesn't resolve CSS custom-property fallback) | AC 4–5 | Unit |
| S3.8 | `agentKey` WITH a token → `style` attribute string is the fallback FORM `var(--ag-<key>, var(--ag-default))`, not a bare `var(--ag-<key>)` — proves the fallback syntax is used unconditionally, not just for unknown keys (a regression here would silently break AC 5 for agent #24 even though S3.7 alone would still pass) | AC 4 | Unit |
| S3.9 | `pointerdown` + `pointermove` on a node invokes `onDragMove(id, x, y)` with updated coordinates | AC 9 | Unit |

**Subtotal: 3 unit tests.**

#### `GraphCanvas.test.tsx` (fixture-driven; AC 18 picks this file over `Ayllu.test.tsx` — do not duplicate in both)

| # | Case | AC | Type |
|---|---|---|---|
| S3.10 | Rendered node count === `fixture.agents.length + fixture.skills.length + fixture.commands.length` — computed from the SAME imported fixture object, never a literal typed twice | AC 18 | Unit |
| S3.11 | Rendered edge count === `fixture.edges.length + fixture.skillLinks.length` | AC 15 | Unit |
| S3.12 | `wheel` event changes the canvas transform `scale`, clamped to `[0.5, 2.0]` — a large delta does not exceed either bound | AC 11 | Unit |
| S3.13 | Empty-vault fixture (`empty: true`, all collections `[]`) renders an explicit empty state, not zero silently-blank nodes | AC 16 | Unit |

**Subtotal: 4 unit tests.**

#### `Ayllu.tsx` composition (co-located or same file as above per AC 18's "pick one")

| # | Case | AC | Type |
|---|---|---|---|
| S3.14 | Loading state renders while `useAylluMap()` is pending (mock the query as pending) | AC 15 | Unit |
| S3.15 | Error state renders when `useAylluMap()` errors | AC 15 | Unit |
| S3.16 | Clicking a node opens `NodeDetailPanel` with that node's data | AC 15 | Unit |
| S3.17 | `useAylluDoc` is NOT invoked (mock/spy shows zero calls) until the user explicitly opens the prompt viewer from `NodeDetailPanel` — proves the `enabled` gate (AC 13's "never prefetches all agents' bodies eagerly") | AC 13, 15 | Unit |
| S3.18 | Opening the prompt viewer displays `useAylluDoc`'s `raw` verbatim (byte-for-byte fixture string, not re-rendered/re-formatted) | AC 15 | Unit |

**Subtotal: 5 unit tests.**

#### `frontend/src/api/ayllu.ts` hook tests

| # | Case | AC | Type |
|---|---|---|---|
| S3.19 | `useAylluMap()` fetches `GET /api/ayllu/map` (mocked), parses with `AylluMap.parse` — assert the FULL returned object matches the fixture (every field), not a partial pick | AC 12 | Unit |
| S3.20 | `useAylluMap()` — a response that fails `AylluMap.parse` (mocked malformed payload) surfaces as a query error, not a silent `undefined`/crash | AC 12 | Unit (edge) |
| S3.21 | `useAylluDoc(kind, id, false)` — `enabled: false` → the fetch function is never called | AC 13 | Unit |
| S3.22 | `useAylluDoc(kind, id, true)` — fetches `GET /api/ayllu/doc/:kind/:id`, parses with `AylluDoc.parse` | AC 13 | Unit |

**Subtotal: 4 unit tests.**

### S9-3 fixture design (`frontend/tests/fixtures/ayllu-map.fixture.ts`)

Per AC 17 — **N small and explicit, recommend 4–5 agents, never 23**:

```ts
export const AYLLU_MAP_FIXTURE: AylluMap = {
  generated: "2026-08-23",
  suite: "test-fixture",
  agents: [
    // at least 1 with a --ag-* token that EXISTS (e.g. "backend-developer")
    // at least 1 with NO --ag-* token (drives S3.7/S3.8) — pick a real
    //   on-demand agent id like "sentry-resolver" so the fixture stays
    //   truthful about vocabulary, OR an explicitly fictitious id if the
    //   architect prefers full fixture independence from the real catalog
    // at least 1 WITH a `phase` value and 1 WITHOUT (drives S3.2)
    // ids deliberately NOT pre-sorted alphabetically (drives S3.4)
  ],
  edges: [ /* at least 1, connecting two fixture agent ids */ ],
  skills: [ /* 1 */ ],
  skillLinks: [ /* 1, agent -> skill */ ],
  commands: [ /* 1 */ ],
};

export const AYLLU_MAP_EMPTY_FIXTURE: AylluMap = {
  generated: "2026-08-23", suite: "test-fixture",
  agents: [], edges: [], skills: [], skillLinks: [], commands: [],
  empty: true,
};
```

**S9-3 planned: 6 (graphLayout) + 3 (GraphNode) + 4 (GraphCanvas) + 5 (Ayllu composition) + 4 (api hooks) = 22 automated tests.**

---

## What we deliberately do NOT test

| Item | Why not | Verified by |
|---|---|---|
| `--ag-*` token count === 24 | S9-3 AC 3 **explicitly forbids** hardcoding this number in a test — it is a self-check for the implementer while diffing, not a coverage target | `git diff --stat` insertions-only check (AC 2) + reviewer read of the token table |
| `tokens.css` diff is insertions-only, no reordering | Not a runtime-observable behavior; a CSS file diff | Reviewer `git diff --stat` |
| `localStorage`/zustand absence; no "Reordenar" button | Q3's negative ACs are phrased as **grep commands** (`grep -rn "localStorage\|zustand" ...` → 0 matches; `grep -in "reordenar\|reset layout" ...` → 0 matches) — a runtime test asserting "this string never appears in the DOM" is weaker and slower than the grep the story itself specifies | Reviewer/orchestrator grep, 0 tokens (rules/17 T9) |
| `backend/src/index.ts` actually mounts `aylluRouter` in the REAL app | S9-2 AC 23 deliberately tests the router against a THROWAWAY `express()` instance, never `index.ts` — so no automated test in this plan exercises the real mount line at all | Reviewer grep (AC 21: exactly one new line) + Phase 6.8 runtime smoke (the only place that boots the real server and hits `/api/ayllu/map` for real) — **flagged below as a real coverage gap, not silently accepted** |
| The full symlink/traversal battery replayed a second time over HTTP | S2.41 replays only a 4-case representative subset; REQ §6.2 explicitly assigns the FULL battery replay to Phase 5.5 (security review), not Phase 6 | Phase 5.5 |
| `hooks`/`scripts`/`rules` map keys | Out of REQ scope entirely (§3) | N/A — schema doesn't define them (S9-1 AC 11) |
| `kuraka.lock` drift | REQ §10 Q4, user-decided OUT | N/A |

---

## Untestable-as-written ACs (Phase 3 input)

1. **S9-2 AC 21** (`index.ts` gains the mount line) — as scoped, this is
   verified ONLY by a grep (reviewer) and the Phase 6.8 smoke, never by an
   automated test between Phase 4 and Phase 6.8. This is consistent with
   the REQ's own choice not to build a `createApp()` factory, but it means
   there is a real window (Phase 4 → 5 → 5.5 → 6) where a typo'd or missing
   mount line would not be caught by `npm -w backend run test`. Recommend
   Phase 3 either accept this explicitly (cheapest) or, if it wants earlier
   coverage, authorize one extra line in the story: a single smoke-style
   test in `backend/tests/index.test.ts` that boots the real `index.ts`
   app (already possible if `index.ts` exports its `app` instance
   separately from `app.listen()` — needs verification, not assumed) and
   asserts `GET /api/ayllu/map` returns something other than 404. Flagging,
   not deciding — this trades against the story's explicit "no `createApp()`
   factory" scope call.
2. **S9-3 AC 8** (`computeLayout` output is a "starting position map only,"
   never mutated by drag updates) — only the pure-function half (S3.6) is
   runtime-testable in isolation. The other half of the claim — that
   `Ayllu.tsx` specifically copies the output into `useState` rather than,
   say, holding a reference and mutating it in place — is a code-shape fact
   best caught by code review (does the component do
   `useState(() => computeLayout(map))` and then only ever
   `setPositions((prev) => ({...prev, [id]: {x,y}}))`?), not by a test that
   can distinguish "copied" from "referenced-but-never-mutated-yet." Noting
   as an accepted code-review-only AC, not a gap requiring a story change.
3. **S9-0 AC 1** (structural file shape "same shape as `frontend/eslint.config.js`
   with these two differences") — inherently a diff/shape comparison, not a
   behavior. Verified by code review, not a test (see S9-0 section above).

No AC in S9-1 was found untestable — every one resolves to either a
typecheck-gate proof or a transitive downstream `.parse()` proof.

---

## Fixtures

| Fixture | Source | Purpose |
|---|---|---|
| `backend/tests/fixtures/vault/` (agents/skills/commands, ~8 files incl. 3 symlinks) | NEW | S9-2 parser + containment battery (see fixture design above) |
| `backend/tests/fixtures/vault-empty/` | NEW | S2.21/S2.38 empty-semantics tests, isolated from the main fixture tree |
| `frontend/tests/fixtures/ayllu-map.fixture.ts` (+ an `..._EMPTY_FIXTURE` export) | NEW | S9-3 component/composition tests |
| Real vault, read-only, environment-guarded (`it.skipIf`) | Existing (`env.vaultRoot` / `<vault>` path) | S2.43/S2.44 parity check ONLY — never written to, never used by any other test in this plan |
| `execFileSync` helper invoking `python3 <vault>/kuraka-map.py` | NEW (parity test only) | Reference-output comparison; arg-array invocation, no shell string (one-writer/one-spawner invariant E still applies to a read-only test helper) |

## Green-test integrity — negative/guard tests that MUST also pass in ISOLATION

Per rules/17 T7 and the framework's standing rule: every "X never happens /
X is not called" test is run alone in addition to the full suite, both when
written (Phase 6) and at coverage validation.

| Guard test | Never-happens claim | Isolation command (adjust per final `test` script — vitest name filter) |
|---|---|---|
| S2.16 | Marker-less agent never throws / never omits its node | `npx vitest run tests/ayllu-map.test.ts -t "no markers"` |
| S2.17 | Broken agent reference never creates a dangling edge, never throws | `npx vitest run tests/ayllu-map.test.ts -t "broken ref"` |
| S2.24–S2.35 battery | Refused vector never reaches `fs.readFileSync` | `npx vitest run tests/aylluRepository.test.ts -t "readDoc refusal vectors"` |
| S2.40 | Malformed request never reaches `readDoc` | `npx vitest run tests/ayllu-routes.test.ts -t "rejects before readDoc"` |
| S2.22 | `empty` is never derived from skills/commands alone | `npx vitest run tests/ayllu-map.test.ts -t "empty independence"` |
| S3.17 | `useAylluDoc` never fires before the prompt viewer opens | `npx vitest run src/routes/Ayllu.test.tsx -t "lazy doc fetch"` |
| S3.6 | `computeLayout`'s own output is never the object a consumer mutates | `npx vitest run src/lib/graphLayout.test.ts -t "no external mutation"` |

**PF-1 caveat for this table**: until PF-1 clears, the FULL-SUITE run's exit
code is false-red (EACCES on the results cache) even when every test above
passes — do not attribute a red full-suite run to any of these guards without
first confirming via the isolated command that the specific guard test
itself is green. `baseline_red` is empty (digest §K) — there is currently
nothing pre-existing to blame a new red on.

## Testability Risks

| Risk | Story | Impact | Mitigation / freeze ask |
|---|---|---|---|
| Route layer reads `env.vaultRoot` directly (AC 1 exempts only the route); it is UNSPECIFIED whether `env.ts` caches `vaultRoot` at module-import time or re-reads it live. If cached at import, `ayllu-routes.test.ts` cannot point the route at a fixture vault via `process.env` mutation without a `vi.resetModules()` dance per test (fragile, slow, easy to get wrong across parallel test files) | S9-2 | Blocks/complicates S2.37–S2.42 (9 endpoint tests) | Phase 3 or the implementer should either (a) confirm `env.vaultRoot` is read live (no caching) so `process.env.KURAKA_VAULT`-style mutation + restore around each test is safe, or (b) export a router FACTORY (`createAylluRouter(vaultRoot?: string)`, defaulting to `env.vaultRoot`) mirroring how AC 23 already builds a throwaway `express()` — the factory form is more robust and matches the story's own testability posture elsewhere. Not re-deriving `env.ts`'s actual behavior here (out of the six read files) — flagging as unverified, not asserting either way. |
| `supertest`/`@types/supertest` cannot be installed until PF-1's `npm install` block clears (root-owned `node_modules`) | S9-2 | Blocks S2.37–S2.42 specifically (9 of 49 planned backend tests); does NOT block S2.1–S2.36 (40 tests, no HTTP layer) | Sequence Phase 6 so the containment battery (security-critical, dependency-free) lands first; HTTP wiring tests land once PF-1 clears and `supertest` installs. REQ §10.1 already gates ALL of Phase 4 on PF-1, so this is a sub-sequencing recommendation within that gate, not a new blocker. |
| `VAULT_UNREADABLE` simulation via `chmod 0o000` (S2.42) is POSIX-only; portability if Windows CI ever lands | S9-2 | S2.42 could be flaky/inapplicable cross-platform | Dev/CI is macOS/POSIX today (same precedent risk accepted in the S5c-1/S5c-2 plan for `chmod 0o555`); if Windows CI ever lands, switch to a `vi.spyOn(fs, "...")` mock variant |
| Symlink fixtures (`escape-symlink.md`, `cross-kind-symlink.md`, `same-dir-symlink.md`) — `fs.realpath` behavior around macOS's `/var` vs `/private/var` symlink can make naive path-equality flaky, same class of issue the S5c-1 plan already flagged for `writeTriageRecord`'s containment tests | S9-2 | S2.33–S2.35 false-fail risk | Compare realpath-to-realpath on BOTH sides of the parent-equality check (AC 15 step 5 already specifies `fs.realpathSync` on both the candidate's dirname AND the kind directory — this is inherent to the AC as written, just noting it needs the same care the existing precedent used) |
| `index.ts` mount line has no automated regression coverage between Phase 4 and Phase 6.8 | S9-2 | See "Untestable as written" #1 | Accept explicitly at Phase 3, or authorize a minimal `index.test.ts` smoke |

## Estimated Test Count: 71 automated

- S9-0: 0 (gate-only)
- S9-1: 0 dedicated (transitively covered by S9-2/S9-3's `.parse()` calls + typecheck gate)
- S9-2: 49 (23 parser/service + 12 containment battery + 3 containment happy-path + 9 endpoint + 2 real-vault-guarded parity)
- S9-3: 22 (6 graphLayout + 3 GraphNode + 4 GraphCanvas + 5 Ayllu composition + 4 api hooks)

## Coverage gate for Phase 6

All 6 gate commands (digest §H) exit `0`, run unpiped, per workspace:

```
npm -w backend  run lint        (S9-0 must have landed first)
npm -w backend  run typecheck
npm -w backend  run test
npm -w frontend run lint
npm -w frontend run typecheck
npm -w frontend run test
```

Plus:
- Every guard test in the "Green-test integrity" table passes BOTH in-suite
  and re-run isolated (name-filtered).
- The parity test (S2.43/S2.44) either runs and passes against the real
  vault, or is confirmed SKIPPED (not silently absent) when the vault path
  doesn't exist — check the skip reason appears in test output, don't just
  check exit 0.
- No test file anywhere in `backend/tests/` or `frontend/src` hardcodes
  `23`, `28`, or `14` as an agent/skill/command count — `grep -rn "\b23\b\|\b28\b\|\b14\b" backend/tests frontend/src/components/graph frontend/src/lib/graphLayout.test.ts frontend/src/routes` should return zero count-shaped matches (numeric literals in unrelated contexts, e.g. a port number, are not a violation — read each hit).
- `baseline_red` stays empty for anything attributable to this cycle — a
  red full-suite run must be traced to a SPECIFIC failing test (isolated
  re-run) before it's accepted as a real regression, not attributed to
  PF-1's EACCES false-red by default, and not attributed to a real failure
  without checking PF-1 isn't the actual cause either.

## Files to Create/Alter (tests only)

- `backend/eslint.config.js` — NEW (S9-0, config not test, listed for completeness)
- `backend/tests/ayllu-map.test.ts` — NEW
- `backend/tests/aylluRepository.test.ts` — NEW
- `backend/tests/ayllu-routes.test.ts` — NEW (depends on `supertest` install — see PF-1 risk)
- `backend/tests/ayllu-parity.test.ts` — NEW (skip-if-real-vault-absent)
- `backend/tests/fixtures/vault/{agents,skills,commands}/*.md` (+ symlinks) — NEW
- `backend/tests/fixtures/vault-empty/agents/` (empty dir) — NEW
- `frontend/src/lib/graphLayout.test.ts` — NEW
- `frontend/src/components/graph/GraphCanvas.test.tsx` — NEW
- `frontend/src/components/graph/GraphNode.test.tsx` — NEW
- `frontend/tests/fixtures/ayllu-map.fixture.ts` — NEW

---

## Phase 6 — Coverage validation

> `test-engineer`, skill `validate-coverage`. Verifies every planned case
> (this document, above) exists in the actual test files and asserts what
> was planned — not a re-authoring pass. Deliberate approved deviations
> (supertest→fetch/raw-http, file consolidation, 8 Phase-5 fix-run
> additions) are NOT flagged below; they were named in the Phase 6 prompt
> as already-approved.

### Coverage matrix

#### S9-0 / S9-1

No dedicated tests planned (gate-only / transitive) — nothing to verify
here; `npm -w backend run lint`/`typecheck` and `npm -w frontend run
typecheck` are orchestrator-run gate checks, not test-file content.

#### S9-2 — parser/service (`ayllu-map.test.ts`, `aylluRepository.test.ts`)

| Case | Status | Evidence |
|---|---|---|
| S2.1 | PRESENT | `aylluRepository.test.ts:43-52` |
| S2.2 | PRESENT | `aylluRepository.test.ts:54-62` |
| S2.3 | PRESENT | `ayllu-map.test.ts:27-29` |
| S2.4 | PRESENT | `ayllu-map.test.ts:31-33` |
| S2.5 | PRESENT | `ayllu-map.test.ts:35-38` |
| S2.6 | PRESENT | `ayllu-map.test.ts:42-44` |
| S2.7 | PRESENT | `ayllu-map.test.ts:46-48` |
| S2.8 | PRESENT | `ayllu-map.test.ts:50-52` |
| S2.9 | CHANGED → fixed this phase | Originally present only inside the combined test at `ayllu-map.test.ts:56-82` (see "Fifth vacuous-green trap" below) — a NEW isolated test now covers it directly at `ayllu-map.test.ts:96-115` (`"S2.9 (isolated)..."`) |
| S2.10 | CHANGED → fixed this phase | Same as S2.9; isolated at `ayllu-map.test.ts:118-137` (`"S2.10 (isolated)..."`) |
| S2.11 (dedupe) | PRESENT | `ayllu-map.test.ts:56-82` — the combined test's single resulting edge, given two markers that would independently double-produce it, is a valid dedupe proof (unaffected by the S2.9/S2.10 finding) |
| S2.12 (self-loop) | PRESENT | `ayllu-map.test.ts:56-82` — `agent-self` case, isolated (third agent, no interaction with S2.9/S2.10's masking) |
| S2.13 | PRESENT | `ayllu-map.test.ts:142-157` |
| S2.14 | PRESENT | `ayllu-map.test.ts:158-173` "multiple ### Phase N headers" test |
| S2.15 | PRESENT | `ayllu-map.test.ts:174-191` "fallback priority" test |
| S2.16 | PRESENT | `ayllu-map.test.ts:215-223` "agent-no-markers.md yields a node..." (static fixture) |
| S2.17 | PRESENT | `ayllu-map.test.ts:224-232` "a marker referencing a nonexistent agent id..." |
| S2.18 | PRESENT | `ayllu-map.test.ts:247-275` "invocable defaults true..." — both subcases (bool `false`, string `"false"`) asserted in one `it()`, not two; no coverage loss, just coarser granularity |
| S2.19 | PRESENT | `ayllu-map.test.ts:247-275`, same test, `fork: true` iff `context: fork` asserted |
| S2.20 | PRESENT | `ayllu-map.test.ts:233-245` "command agents/skills are computed via refs..." |
| S2.21 | PRESENT | `ayllu-map.test.ts:277-288` "agents dir present with zero .md files -> empty: true" |
| S2.22 | PRESENT | `ayllu-map.test.ts:289-307` "agents non-empty, skills/commands empty..." |
| S2.23 | PRESENT | `ayllu-map.test.ts:310-316` "the assembled map never carries a 'raw' field..." |

#### S9-2 — containment battery + happy path (`aylluRepository.test.ts`)

| Case | Status | Evidence |
|---|---|---|
| S2.24–S2.35 | PRESENT (all 12) | `aylluRepository.test.ts:158-183`, `it.each(refusalVectors)` — every vector/kind/error-type matches the plan table row for row; each asserts both the thrown error type AND `readFileSync` not called |
| S2.36 | PRESENT | `aylluRepository.test.ts:221-237` — 3 sub-cases (agent/skill/command) in one `it()` with a loop, each asserting exact bytes + `readFileSync` called exactly once (this is the required positive control for the S2.24-35 spy — proves the spy mechanism itself is live, not just that it stayed silent) |

#### S9-2 — routes (`ayllu-routes.test.ts`)

| Case | Status | Evidence |
|---|---|---|
| S2.37 | PRESENT | `ayllu-routes.test.ts:80-98` — full `AylluMap.parse()`, `toMatchObject` asserts every field named in the plan (`tools`, `disallowed`, `skills`, `memory`, `maxTurns`) on `agent-with-markers`, not just `id`/`desc` |
| S2.38 | PRESENT | `ayllu-routes.test.ts:119-126` |
| S2.39 | PRESENT | `ayllu-routes.test.ts:141-151` — exact byte comparison against `fs.readFileSync` of the fixture file |
| S2.40 | PRESENT | `ayllu-routes.test.ts:166-177` |
| S2.41 | PRESENT (all 4) | `ayllu-routes.test.ts:206-218`, `it.each` |
| S2.42 | PRESENT | `ayllu-routes.test.ts:248-259` |

#### S9-2 — parity (`ayllu-parity.test.ts`)

| Case | Status | Evidence |
|---|---|---|
| S2.43 | PRESENT | `ayllu-parity.test.ts:105-113` — agent id set equality |
| S2.44 | CHANGED (stricter than planned, justified) | Plan called for a **subset** comparison on edges ("never equality — TS drops auto edges by design"). The actual test (`ayllu-parity.test.ts:126-135`) instead **filters** `src !== "auto"` out of the Python side and asserts **equality** on the remainder — per the test's own comment, "per freeze section 5." This is stricter, not weaker: a subset check can never catch the TS builder silently *dropping* a legitimate non-auto edge (fewer elements always satisfies subset); the filter+equality form does catch that. Also extends beyond the plan to cover `skillLinks` pair-set + `kind` equality and `suite` equality — additional assertions, not substitutions. Not flagging as a gap; noting because it visibly deviates from the plan's literal text and a reviewer diffing against this document should not read that as unauthorized scope creep. |

**S9-2 subtotal: 49/49 planned cases present** (2 upgraded from "present-but-masked" to properly isolated this phase; 1 case exceeds the plan's rigor in an approved-by-freeze direction).

#### S9-3 — frontend

| Case | Status | Evidence |
|---|---|---|
| S3.1 | PRESENT | `graphLayout.test.ts:6-10` |
| S3.2 | PRESENT | `graphLayout.test.ts:12-27` |
| S3.3 | PRESENT | `graphLayout.test.ts:29-40` |
| S3.4 | PRESENT | `graphLayout.test.ts:42-54` |
| S3.5 | PRESENT | `graphLayout.test.ts:56-59` |
| S3.6 | PRESENT | `graphLayout.test.ts:61-73` |
| S3.7 | PRESENT | `GraphNode.test.tsx:26-42` |
| S3.8 | PRESENT | `GraphNode.test.tsx:44-61` |
| S3.9 | PRESENT | `GraphNode.test.tsx:63-83` — asserts delta math (`dx=30,dy=-10` → `(40,10)` from `(10,20)`), not just "was called" |
| S3.10 | PRESENT | `GraphCanvas.test.tsx:49-64` — count derived from the SAME imported fixture, per plan's anti-hardcode instruction |
| S3.11 | PRESENT | `GraphCanvas.test.tsx:66-79` |
| S3.12 | PRESENT | `GraphCanvas.test.tsx:81-104` |
| S3.13 | PRESENT | `GraphCanvas.test.tsx:146-158` |
| S3.14 | PRESENT | `GraphCanvas.test.tsx:162-169` |
| S3.15 | PRESENT | `GraphCanvas.test.tsx:171-179` |
| S3.16 | PRESENT | `GraphCanvas.test.tsx:181-193` |
| S3.17 | PRESENT | `GraphCanvas.test.tsx:195-217` — asserts zero `/api/ayllu/doc/` calls before the click, then a call after — real before/after control, not just "eventually called" |
| S3.18 | PRESENT | `GraphCanvas.test.tsx:219-236` — `textContent` compared to the exact raw fixture string |
| S3.19 | PRESENT | `GraphCanvas.test.tsx:240-245` — `toEqual` against the full fixture object (deep equality, every field) |
| S3.20 | PRESENT | `GraphCanvas.test.tsx:247-252` |
| S3.21 | PRESENT | `GraphCanvas.test.tsx:254-260` |
| S3.22 | PRESENT | `GraphCanvas.test.tsx:262-270` |

**S9-3 subtotal: 22/22 planned cases present.**

### Counts

| | Planned | Present | Missing | Changed |
|---|---|---|---|---|
| S9-0 | 0 | 0 | 0 | 0 |
| S9-1 | 0 | 0 | 0 | 0 |
| S9-2 | 49 | 49 | 0 | 2 (S2.9/S2.10 masking, fixed this phase; S2.44 stricter-than-planned, justified) |
| S9-3 | 22 | 22 | 0 | 0 |
| **Total** | **71** | **71** | **0** | **2** |

Plus the 8 Phase-5 fix-run additions (named in the Phase 6 prompt, not
re-verified line by line here since they were not part of this plan's
contract): malformed-frontmatter degradation, refusal-message equality,
path-free `VaultUnreadableError` messages, arrow-key drag scoping (node
vs. canvas, ×3), and the `PromptViewer` dialog contract (×2).

### Fifth vacuous-green trap

**`ayllu-map.test.ts:56-82` (pre-edit) — the combined "Receives from" +
"Delivers to" test could not distinguish "both extraction paths work"
from "only one does."**

The service has two independent extraction call sites,
`backend/src/services/ayllu-map.ts:153-154`:

```
153:    ...refs(marker(body, "Receives from"), agentIdSet).map((src) => ({ from: src, to: id })),
154:    ...refs(marker(body, "Delivers to"), agentIdSet).map((dst) => ({ from: id, to: dst })),
```

The planned S2.9 case ("Receives from" produces `{from: other, to:
self}`) and S2.10 case ("Delivers to" produces `{from: self, to:
other}`) were both folded into one fixture scenario: `agent-a` has
`**Receives from:** \`agent-b\`` and `agent-b` has `**Delivers to:**
\`agent-a\``. Both markers, if each works correctly, resolve to the
exact same edge tuple `{from:"agent-b", to:"agent-a"}`, and the test
asserts `map.edges` equals a single-element array containing that tuple.

**The trap:** if line 153 (`"Receives from"`) were completely broken —
wrong label string, accidentally calling `marker(body, "Delivers to")`
twice, a typo'd case — `agent-a`'s marker would produce zero edges, but
`agent-b`'s `"Delivers to"` marker (line 154, working correctly) would
still independently produce `{from:"agent-b", to:"agent-a"}`. After
`dedupeEdges`, the result is still exactly one edge equal to the
expected value. **The test passes with half the mechanism dead.** The
same holds symmetric for a broken line 154 masked by a working line 153.
Verified this is a real, isolated risk (not a shared code path) by
reading both call sites above — they are two separate `marker(body,
"...")` invocations with two separate literal label strings, not one
generic function looping over both.

**Fix applied**: added `ayllu-map.test.ts:96-115` (S2.9 isolated) and
`:118-137` (S2.10 isolated), each using a target agent with **no**
reciprocal marker, so each direction is the *only* possible source of
its edge. Ran isolated
(`npm -w backend run test -- ayllu-map.test.ts -t "isolated"`, unpiped,
output redirected to a file per T7): **2 passed, 18 skipped** — the
EACCES-on-results-cache exit 1 is the documented PF-1 false-red (same
class this plan already calls out for the full suite), not a test
failure; confirmed by reading the redirected log, not the shell exit
code alone. Also ran the full file unfiltered: **20 passed (20)**, same
false-red exit code, same log-based confirmation.

This earns its place: it is a real gap the existing test could not have
caught (a total breakage of one of the two edge-extraction directions),
it is cheap (2 small tests, no new fixture infrastructure), and it
directly extends the cycle's own pattern of previously-caught masking
bugs (the 4 traps named in the Phase 6 prompt) — a 5th instance of the
same failure class: two code paths converging on one observable value.

### Genuine coverage gaps (ranked by risk) — none serious enough for a new test this phase

1. **`backend/src/index.ts` mount line** — already flagged by the plan
   itself ("Untestable-as-written ACs" #1) as accepted risk, covered only
   by reviewer grep + Phase 6.8 runtime smoke. Re-confirmed still true:
   no `index.test.ts` exists in `backend/tests/`. Not a new finding —
   restating that the accepted gap is still open, per this phase's
   mandate to prove nothing was silently dropped.
2. **S2.9/S2.10 combined-test masking** — see "Fifth vacuous-green trap"
   above; fixed in this phase, not left open.
3. **`skillLinks` `kind` field resolution** — the plan flagged the
   `AylluEdge`-vs-`{from,to,kind}` shape as an open Phase 3 question with
   a named isolation helper (`toFromToPairs`). The actual parity test
   (`ayllu-parity.test.ts:93-102`, `groupPythonSkillLinksByPair`) shows
   Phase 3 resolved this by keeping a `kind` field on `skillLinks` and
   comparing it where unambiguous. This is a resolved design question,
   not a coverage gap — noting it only so a reader of this plan doesn't
   mistake the "open question" framing above for still-open.
4. No other unasserted-behavior risk was found in the 7 test files
   surveyed that meets the bar of "worth a new test now" — the guard
   tests in the plan's "Green-test integrity" table were spot-checked for
   isolation-safety (S2.9/S2.10's neighbors, S2.16, S2.17, S2.22, S2.40
   all use disposable per-test `mkVault()` or `beforeAll`+`afterEach`
   `vi.restoreAllMocks()`, no shared mutable module state), and no
   `toMatchObject`/partial-matcher use was found hiding a field that
   matters (S2.37 and S3.19 both assert full-object/full-field coverage
   as the plan required).

### Did not modify

No source under `backend/src` or `frontend/src` was touched. The only
file changed is this test plan (this section) and
`backend/tests/ayllu-map.test.ts` (2 new tests, additive only — nothing
removed or altered in the file's existing 18 tests, confirmed by the
20-passed unfiltered run above).
