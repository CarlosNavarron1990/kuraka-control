# Test Plan: REQ-20260704-gold-content-apply (S5c cut)

> Phase 2.5 output — `test-engineer`, skill `plan-tests`.
> Contract for Phase 4 implementers and Phase 3 architect review.
> Stack: TypeScript + Express, vitest colocated (`*.test.ts` next to source).
> Green = `make check` (lint + typecheck + test — LL-014). No DB: the vault
> filesystem is the store; ALL tests run against disposable `mkdtemp` vaults.
> The REAL vault `agents/*.md` is never read-written by any suite (read-only
> checksum comparison is the one sanctioned real-vault access — existing
> precedent in `backend/src/routes/triage.test.ts` ~line 700).

## Stories Covered

- S5c-1: Firewall `writeFrameworkPatch` + ACTIVE token refusal (`REQ-20260704-S5c-1-firewall-writeFrameworkPatch.md`)
- S5c-2: Sidecar patch pipeline + `applyTriage` dispatch flip + route mapping (`REQ-20260704-S5c-2-sidecar-pipeline-dispatch-flip.md`)
- S5c-3: Confirm-surface honesty + sidecar convention + smoke doc (`REQ-20260704-S5c-3-modal-copy-template-smoke.md`)

## Excluded Categories (MANDATORY out-of-scope check — read FIRST)

From the stories' Out of Scope sections. **No test case below covers any of
these.** No scope conflicts found — every exclusion is consistent with the
in-scope ACs, so no "Test Plan vs Story Scope Conflict" finding is raised.

From S5c-1 Out of Scope:
1. **Blank-payload refusal at the FIREWALL** — blank detection is S5c-2's
   pre-token *service* guard. No firewall test asserts refusal of blank bytes
   unless the Phase-3 freeze explicitly adds that obligation (if it does, add
   2 vectors to the S5c-1 battery at freeze time — flagged, not planned).
2. **`rules/`, `agents/contexts/**`, `project_patch` write classes** — no test
   plans a *successful* write to these (the refusal of `contexts/x.md` nesting
   IS in scope as a containment vector, per S5c-1 AC7).
3. **Sidecar resolution/read, `applyTriage` dispatch, route mapping, contracts
   constants** — none tested in the S5c-1 suite (all S5c-2).
4. **Changes to `writeTriageRecord`, `confirmToken.ts`, routes/services** —
   no new behavioral tests for these; only "left untouched" guard assertions.

From S5c-2 Out of Scope:
5. **Frontend behavior** — no frontend test in S5c-2 (modal copy is S5c-3).
6. **Base-hash staleness refusal** — OUT in v1 (user-approved). No staleness
   test. Do not add speculatively even if a meta sidecar appears at the freeze.
7. **Optional meta sidecar** (REQ §12(d)(i)) — not planned; Phase-3 amendment
   territory.
8. **Overrides warning; mount/fan-out (S7, RL-3)** — no tests.
9. **`confirmToken.ts` redesign** — FROZEN; no new token-internals tests
   (existing `confirmToken.test.ts` stays untouched).
10. **App writing sidecars** — no test creates `retro-triage/patches/` via app
    code paths (test *fixtures* write sidecars directly with `fs`, which is the
    documented human/retro authoring stand-in). The e2e adds a read-only
    invariant assertion (sidecar bytes unchanged after apply) — that guards the
    invariant, it does not test an excluded feature.

From S5c-3 Out of Scope:
11. **Modal structural/flow changes** — no new modal-flow tests; the
    `{ finding_id, confirm_token }` payload expectation is asserted by the
    EXISTING test corpus which must pass unmodified (only the one copy string
    expectation evolves).
12. **Patch-preview endpoint** — no test.
13. **Backend changes in S5c-3** — none; the smoke doc is manual process
    documentation, not an automated suite.

---

## S5c-1 — Firewall `writeFrameworkPatch`

### Expected functions per layer

| Layer | Function (expected) | Notes |
|---|---|---|
| Repository | `writeFrameworkPatch(basename, payloadBytes, tokenAssertion, …)` — exact signature frozen in Phase 3 (AC1) | NEW export in `backend/src/repositories/writeFirewall.ts` |
| Repository (type) | `WriteFirewallCode` union extended with `"TOKEN_UNVERIFIED"` (AC3) | Compile-time contract — exercised by tests that assert the code string; no `as` cast anywhere (LL-014) |

No service/route/frontend functions in this story (unreachable-from-HTTP by design).

### Testability constraints (contract for the implementer)

1. **Temp-dir injectability**: `writeFrameworkPatch` must resolve its target
   `agents/` dir through the SAME mechanism `writeTriageRecord` already uses to
   let `writeFirewall.test.ts` run against `mkdtemp` dirs (whatever that
   mechanism is — parameter or vault-root config — reuse it, don't invent a
   second one). If the Phase-3 signature does not make the agents-dir reachable
   from a temp vault, the entire AC7/AC12 battery is unwritable → hard freeze
   requirement.
2. **Token gate is the FIRST statement** (AC2) — testable black-box only if the
   gate truly precedes fs: the ordering test passes a *nonexistent* agents-dir
   (temp path never created) + valid basename + falsy assertion and requires
   `TOKEN_UNVERIFIED`. Any fs call before the gate would surface a different
   error — this is the behavioral proof, no fs spying needed.
3. **Simulated fs failure** (AC8): the WRITE_FAILED path needs an injectable
   rename failure. Reuse the exact technique the existing `writeTriageRecord`
   WRITE_FAILED test already uses (AC8 says "same failure hygiene" — same test
   technique). If none exists, preferred zero-mock technique: `chmod 0o555` the
   temp agents dir after guard resolution is impossible, so fall back to
   `vi.spyOn` on the fs module — architect to confirm at freeze (see Risks).
4. **Data-driven vectors**: the AC7 battery must be written as a parametrized
   table (`it.each`) so Phase 5.5 can extend rows cheaply (story Technical Note).

### Test cases (all UNIT, in `backend/src/repositories/writeFirewall.test.ts` — ALTER, new describe blocks)

| # | Case | Type | Category |
|---|---|---|---|
| 1.1 | AC7 refusal-vector battery — all 14 rows of the story's table BY REFERENCE (13 normative + 1 illustrative `%2F` row), data-driven; each row asserts thrown code AND empty dir afterwards (no target, no `*.tmp*` remnant) | Unit ×14 | Error/Edge |
| 1.2 | Gate-ordering proof: VALID basename + payload, assertion absent, agents-dir a nonexistent path → `TOKEN_UNVERIFIED` (not ENOENT, not `PATH_FORBIDDEN`); path still nonexistent after | Unit | Error (guard) |
| 1.3 | Gate-before-containment: INVALID basename (`../escape.md`) + falsy assertion → `TOKEN_UNVERIFIED` wins (proves gate precedes containment checks) | Unit | Edge (guard) |
| 1.4 | Byte round-trip happy path (AC6/AC8): payload = captured real agent-file bytes (frontmatter + ``` fences + non-ASCII) WITH trailing `\n` → `readFileSync(target)` Buffer-equal to payload; no tmp remnant | Unit | Happy |
| 1.5 | Byte round-trip: same payload WITHOUT trailing newline → Buffer-equal (no newline normalization) | Unit | Edge |
| 1.6 | Byte round-trip: payload with CRLF line + double trailing newline → Buffer-equal | Unit | Edge |
| 1.7 | Overwrite of an EXISTING `agents/<name>.md` in the temp dir → new bytes exactly, atomic (idempotent full-content rewrite — this is the S5c-2 crash-window primitive) | Unit | Happy |
| 1.8 | Simulated rename failure → `WriteFirewallError("WRITE_FAILED")`, tmp file cleaned up, target unchanged | Unit | Error |
| 1.9 | Left-untouched guard: entire PRE-EXISTING `writeFirewall.test.ts` corpus passes WITHOUT modification (AC9) — verification, not a new test; reviewer confirms zero edits to existing blocks | — | Guard |

AC10 (single-writer grep) and AC11 (unreachable-from-HTTP grep) are **reviewer
verification greps**, not runtime tests — the exact commands are in the story;
the code-reviewer runs them in Phase 5.

**S5c-1 planned: 20 unit tests** (14 vectors + 6 discrete), 0 integration, 0 e2e.

---

## S5c-2 — Sidecar pipeline + dispatch flip + route mapping

### Expected functions per layer

| Layer | Function (expected) | Notes |
|---|---|---|
| Repository | Sidecar resolve+read, e.g. `readPatchSidecar(vaultRoot?, cardId, findingId)` → typed result (found bytes / missing / unreadable / blank) | NEW `backend/src/repositories/patchSidecar.ts` (or Phase-3-chosen host module). Discriminated union result, app-owned (LL-008); raw fs errors never escape (AC4) |
| Service | `applyTriage` framework branch (MODIFY): strict target validation + sidecar read AFTER RL-5, BEFORE token branch; gold-write-first ordering after verify OK | `backend/src/services/triageActions.ts` |
| Route | `POST /api/triage/:id/apply` — NEW error mappings only (PATCH_MISSING→400, malformed target→400 BAD_REQUEST, firewall TOKEN_UNVERIFIED→403) | `backend/src/routes/triage.ts` |
| Contracts | `TRIAGE_ERROR_PATCH_MISSING`, `TRIAGE_ERROR_TOKEN_UNVERIFIED` constants | `packages/contracts/src/index.ts`; tests import constants, never magic strings |

### Testability constraints

1. **Sidecar reader is temp-dir-testable**: it must resolve
   `retro-triage/patches/` from the same vault-root mechanism the rest of the
   repository layer uses with temp vaults (the existing S5b-2 suites already
   run `applyTriage` against `mkdtemp` vaults — the reader must ride that same
   root, NOT a hardcoded `process.env.KURAKA_VAULT` read at import time).
2. **Typed sentinel, no throw of raw fs errors** (AC4): the union must let the
   service test distinguish missing vs unreadable vs blank without `try/catch`
   on fs error codes, and let unit tests assert each variant without `as`
   casts (LL-014).
3. **Trim-only-for-detection** (AC3): the reader must return the ORIGINAL bytes
   alongside/instead of any trimmed value — test 2.6 below is only writable if
   the untrimmed bytes are observable in the result.
4. **Gold-write-failure injection** (AC17 crash-window row): the service test
   needs a failure BETWEEN "verify OK" and "card transition". Preferred
   zero-mock mechanism: `chmod 0o555` the temp vault's `agents/` dir before the
   confirmed apply (rename into it fails → WRITE_FAILED), assert card
   untransitioned + token unconsumed, then `chmod 0o755` and re-apply with the
   SAME token → 200 and identical bytes. Fallback if chmod proves flaky:
   `vi.spyOn`/module-mock of `writeFrameworkPatch` with
   `mockImplementationOnce(throw)`. **Architect must pick one at the freeze**
   (see Risks) — the story's AC is unwritable without a sanctioned mechanism.
5. **"No token minted" observability** (AC8-ii/AC9): pre-token refusals must be
   assertable as "no mint occurred". `confirmToken.ts` is FROZEN, so reuse
   whatever seam the existing S5b-2 token-vector tests in
   `triageActions.test.ts` already use to observe mint/consume state; if that
   seam only shows consumption, the fallback assertion is behavioral: the 400
   result carries no token payload AND a subsequent apply-without-token still
   403-mints normally (flow not corrupted). Architect confirms the seam.
6. **Route TOKEN_UNVERIFIED mapping is HTTP-unreachable by design** (AC15): it
   must be testable at unit level — either the route's error-mapping helper is
   an exported function, or the service module is mockable so the route test
   can make `applyTriage` throw `WriteFirewallError("TOKEN_UNVERIFIED")` once.
   One of the two must be frozen in Phase 3.
7. **Fixture evolution, not duplication** (AC16): the existing 200-framework-
   apply fixtures in `triageActions.test.ts` and `routes/triage.test.ts` are
   evolved IN PLACE to gain sidecar + target agent file. Implementer runs the
   story's grep inventory (`grep -n "applyTriage\|/apply" …`) first.

### Test cases

Repository unit — `backend/src/repositories/patchSidecar.test.ts` (NEW):

| # | Case | Type | Category |
|---|---|---|---|
| 2.1 | Path convention (AC1): card `2026-06-06-sie_v2`, finding `P2` → reads `retro-triage/patches/2026-06-06-sie_v2.P2.md` from temp vault | Unit | Happy |
| 2.2 | Raw-bytes pass-through (AC2, LL-013): sidecar = captured real agent-file bytes (frontmatter, fences, trailing newline) → result bytes Buffer-equal to file bytes | Unit | Happy |
| 2.3 | Missing sidecar file → `missing` sentinel (no throw) | Unit | Error |
| 2.4 | Unreadable sidecar (path is a directory, or `chmod 0o000`) → `unreadable` sentinel (no raw fs error escapes) | Unit | Error |
| 2.5 | Zero-byte sidecar → `blank` sentinel | Unit | Edge |
| 2.6 | Whitespace-only sidecar (`" \n\t\n"`) → `blank`; AND a payload of `"\n content \n"` is NOT blank and its returned bytes are UNTRIMMED (Buffer-equal) | Unit ×2 | Edge |

Service — `backend/src/services/triageActions.test.ts` (ALTER, temp vaults):

| # | Case | Type | Category |
|---|---|---|---|
| 2.7 | Target-validation edge table (AC6) — all 7 rows BY REFERENCE (6 normative incl. the LIVE OBS-1 decorated cell verbatim, + 1 illustrative trailing-space row), data-driven; each: 400 BAD_REQUEST result, NO token minted (constraint 5), nothing written | Unit ×7 | Error/Edge |
| 2.8 | Dispatch matrix (AC17) — project apply: card transitions, temp-vault `agents/` byte-identical before/after (AC12), no sidecar read needed (no sidecar in fixture, still succeeds) | Integration | Happy |
| 2.9 | Framework apply w/o token → ConfirmRequired (403-class); nothing written (no gold, no card change) — EVOLVED in place with sidecar fixture present | Integration | Happy (gate) |
| 2.10 | Framework apply + valid token → sidecar bytes Buffer-equal on `<temp>/agents/<name>.md`; finding cell `applied`; frontmatter `date` + every untouched card line byte-preserved (LL-013) — EVOLVED in place | Integration | Happy |
| 2.11 | Sidecar missing → PATCH_MISSING, PRE-token (no mint), no consume, nothing written (neither agents/ nor card) | Integration | Error |
| 2.12 | Sidecar blank, zero-byte variant → PATCH_MISSING (same assertions as 2.11) | Integration | Edge |
| 2.13 | Sidecar blank, whitespace-only variant → PATCH_MISSING | Integration | Edge |
| 2.14 | Guard ordering (AC8-i): RL-5 sibling conflict + MISSING sidecar → 409 CONFLICT (not PATCH_MISSING) — proves sidecar check runs after RL-5; existing S5b-2 409 envelope byte-identical | Integration | Edge (guard) |
| 2.15 | Gold-write failure (constraint 4): confirmed apply with write forced to fail → error result (500-class), card NOT transitioned, token NOT consumed | Integration | Error |
| 2.16 | Crash-window recovery: after 2.15, retry with the SAME token → 200, sidecar bytes on target, card transitioned (idempotent full-content rewrite) | Integration | Edge |
| 2.17 | RL-5 sibling conflict on the happy fixture → 409 unchanged (EVOLVED existing test; regression guard) | Integration | Guard |
| 2.18 | Invariant guard (AC7, RL-6): project apply never spawns — reviewer grep (`spawn|execFile|exec\b|mount` → 0 in triageActions.ts) + test 2.8's agents-untouched assertion is the runtime half | — | Guard |

Route — `backend/src/routes/triage.test.ts` (ALTER):

| # | Case | Type | Category |
|---|---|---|---|
| 2.19 | 400 envelope `{ error: "PATCH_MISSING" }` (constant `TRIAGE_ERROR_PATCH_MISSING` asserted, not a string literal) when sidecar missing | Endpoint | Error |
| 2.20 | 400 envelope `{ error: "BAD_REQUEST" }` for malformed target (decorated OBS-1 cell fixture) | Endpoint | Error |
| 2.21 | TOKEN_UNVERIFIED mapping → 403 `{ error: "TOKEN_UNVERIFIED" }` via the unit-level seam (constraint 6) — NOT by contriving an HTTP repro | Unit (route mapper) | Error (defense-in-depth) |
| 2.22 | e2e temp-vault gold round-trip: POST apply w/o token → 403 mint payload → re-POST `{ finding_id, confirm_token }` → 200 disk-truth doc; gold bytes Buffer-equal on temp vault; sidecar file bytes UNCHANGED (read-only invariant, Excluded #10) | E2E | Happy |
| 2.23 | Real-vault-untouched (AC18): extend the existing ~line-700 mechanism to snapshot/compare `process.env["KURAKA_VAULT"]` `agents/*.md` before/after the whole suite — read-only reference comparison | E2E | Guard |
| 2.24 | Existing envelope regression: 403 CONFIRM_REQUIRED mint payload, 409, 404, 500, 200 `TriageActionResponse` all pass WITHOUT envelope edits (fixtures gain sidecars only) — verification of evolved corpus, not new tests | — | Guard |

AC11 (single construction site of the token assertion) and AC21–23 (zero-diff
files) are **reviewer greps/diff checks** in Phase 5, not runtime tests.

**S5c-2 planned: 15 unit (6 repo + 7 target-table + 2 route-mapper-ish) +
10 integration + 2 e2e = 27 tests** (plus in-place evolution of the existing
S5b-2 apply fixtures — no new files beyond `patchSidecar.test.ts`).

---

## S5c-3 — Modal copy + template + smoke doc

### Expected functions per layer

| Layer | Item | Notes |
|---|---|---|
| Frontend | `ConfirmApplyModal` subtitle string (line 134) | ONE string change; no new props/queries |
| Docs | `<vault>/retro-triage/_TEMPLATE.md` "Patches" section; `docs/process/smoke-tests/SMOKE-S5c.md` | Not automated-testable — verified by reviewer checklist + manual smoke run |

### Test cases

| # | Case | Type | Category |
|---|---|---|---|
| 3.1 | EVOLVE IN PLACE the existing copy expectation in `ConfirmApplyModal.test.tsx` to the new subtitle (names BOTH effects: gold write + card mark). No parallel test, none deleted. Grep gate: `grep -rn "mark the finding as applied" frontend/src` → 0 hits after | Unit (frontend) | Happy |
| 3.2 | Full frontend + backend suites green with ONLY that one expectation changed (AC9) — verification | — | Guard |
| 3.3 | Manual smoke: `SMOKE-S5c.md` scripts the temp-vault UI round-trip (403 → modal shows NEW copy → confirm → gold bytes = sidecar bytes; real-vault checksum before/after) | Manual E2E | Happy |

**Untestable-as-written (accepted, by design)**: S5c-3 AC5/AC6 (template
content) and AC7/AC8 (smoke doc content + never-real-vault header) have no
automated test — they are doc artifacts verified by the code-reviewer against
the AC checklist and exercised by the manual Phase 6.8 smoke run. No story AC
in S5c-1/S5c-2 was found untestable.

**S5c-3 planned: 1 evolved frontend unit test, 0 new automated, 1 manual smoke.**

---

## Fixtures

| Fixture | Source | Purpose |
|---|---|---|
| `mkdtemp` temp-dir helpers | `writeFirewall.test.ts` (exists) | S5c-1 agents-dir sandboxes |
| Temp-vault builder (card + retro-triage tree) | `triageActions.test.ts` / `routes/triage.test.ts` S5b-2 suites (exist) | Base for all S5c-2 fixtures — EXTEND, don't fork |
| Real-vault-untouched snapshot/compare | `routes/triage.test.ts` ~line 700 (exists) | Extend coverage to `agents/*.md` (test 2.23) |
| Token mint/verify flow helpers | `triageActions.test.ts` token vectors (exist) | Reuse for no-mint observability (constraint 5) |
| `GOLD_AGENT_PAYLOAD` — **captured real payload**: byte copy of an actual vault `agents/*.md` (frontmatter + fences + non-ASCII), embedded as fixture at authoring time (read-only capture, never runtime-read from the real vault) | NEW (shared constant/fixture file) | LL-013 byte round-trip in 1.4–1.7, 2.2, 2.10, 2.22; satisfies plan-tests rule 8 (no hand-described payloads) |
| `seedAgentFile(vault, name, bytes)` | NEW helper | Puts target `agents/<name>.md` in temp vaults |
| `writeSidecar(vault, cardId, findingId, bytes)` | NEW helper (test-side `fs` write — stands in for the human/retro author) | All sidecar-present fixtures |
| Decorated-target card fixture — the LIVE OBS-1 cell verbatim: `` `rules/17-kuraka-token-optimizations.md` (Rule T6) `` | NEW (card fixture variant) | 2.7 row 2, 2.20 |
| Symlinked agents-dir (points outside temp vault) | NEW (S5c-1 only) | AC7 symlink vector |
| Read-only `agents/` dir (`chmod 0o555`) or fs-failure mock — Phase-3 pick | NEW | 1.8, 2.15–2.16 |

## Green-test integrity — negative/guard tests that MUST also pass in ISOLATION

Per the framework rule (S5b-2 pattern): every "X never happens" test is run
alone in addition to the full suite, both when written (Phase 6) and at
coverage validation. Green in-suite but red isolated = order-dependent — fix
before counting as coverage. Exact commands (from `backend/`; vitest name
filter `-t` matches the describe/it title the implementer gives — titles below
are the required naming so the commands stay stable):

| Guard test | Never-happens claim | Isolation command |
|---|---|---|
| 1.1 battery (refusal rows) | never writes on refusal (no target, no tmp) | `npx vitest run src/repositories/writeFirewall.test.ts -t "writeFrameworkPatch refusal vectors"` |
| 1.2 / 1.3 | no fs call before token gate | `npx vitest run src/repositories/writeFirewall.test.ts -t "TOKEN_UNVERIFIED fires first"` |
| 2.8 | project apply never touches `agents/` (RL-6) | `npx vitest run src/services/triageActions.test.ts -t "S5c-2 project apply"` |
| 2.11–2.13 | refusal without token mint (PATCH_MISSING pre-token) | `npx vitest run src/services/triageActions.test.ts -t "PATCH_MISSING"` |
| 2.7 battery | malformed target: no mint, no write | `npx vitest run src/services/triageActions.test.ts -t "strict gold-target validation"` |
| 2.15 | failed gold write never transitions card / never consumes token | `npx vitest run src/services/triageActions.test.ts -t "gold write FIRST"` |
| 2.23 | suite never touches the real vault | `npx vitest run src/routes/triage.test.ts -t "NEVER touch the real vault"` |
| 2.21 | TOKEN_UNVERIFIED unreachable via HTTP (mapping-only) | `npx vitest run src/routes/triage.test.ts -t "TOKEN_UNVERIFIED mapping"` |

(If the workspace requires it, the equivalent `npm test -w backend -- run <file> -t "<title>"` form is acceptable — same filters.)

## Testability Risks

| Risk | Story | Impact | Mitigation / freeze ask |
|---|---|---|---|
| `writeFrameworkPatch` signature not frozen (AC1): if the agents-dir is not injectable/temp-routable, the ENTIRE S5c-1 battery is unwritable | S5c-1 | Blocks 20 tests | Phase-3 freeze MUST make the target dir reach temp vaults via the same mechanism `writeTriageRecord` tests already use |
| Gold-write-failure injection between verify-OK and card transition (the "gold applied but card stale" crash window) has no sanctioned mechanism yet | S5c-2 | Blocks 2.15/2.16 (crash-window recovery — a normative AC17 row) | Architect picks at freeze: (a) `chmod 0o555` temp `agents/` (zero-mock, preferred) or (b) one-shot module mock of `writeFrameworkPatch`. Plan assumes (a) with (b) fallback |
| "No token minted" is not directly observable if `confirmToken.ts` (FROZEN) exposes no test seam | S5c-2 | 2.7/2.11–2.13 assert mint-absence only indirectly | Reuse the S5b-2 token-vector seam; if none, freeze the behavioral fallback (400 carries no token + subsequent mint flow intact) as the accepted proof |
| Route TOKEN_UNVERIFIED mapping is HTTP-unreachable by construction | S5c-2 | 2.21 needs a unit seam | Freeze: exported error-mapper OR mockable service module — one of the two |
| WRITE_FAILED simulation portability (chmod semantics differ on Windows) | S5c-1/2 | 1.8/2.15 could be flaky cross-platform | Dev/CI is macOS/POSIX; if Windows CI ever lands, switch to the mock variant |
| Fixture evolution (AC16) touching ~46K/47.9K-line test files risks accidental envelope edits | S5c-2 | Silent contract drift | Grep inventory FIRST (command in story AC16); reviewer diff-checks that only fixture-setup lines changed in existing tests |
| Symlink vector on temp dirs: `fs.realpath` on macOS `/var` vs `/private/var` can make naive path-equality flaky | S5c-1 | AC7 symlink row false-fails | Compare realpath-to-realpath on BOTH sides (the existing `writeTriageRecord` suite already survives this — copy its comparison) |

## Estimated Test Count: 48 automated (+1 manual smoke)

- Unit: 35 (S5c-1: 20 · S5c-2 repo/target-table/mapper: 14 · S5c-3: 1 evolved)
- Integration (service, temp vault): 10 (S5c-2)
- Endpoint/E2E: 4 (S5c-2: 2.19, 2.20, 2.22, 2.23) — plus evolved-corpus regression passes (2.24, 1.9, 3.2) which add 0 new tests
- Manual: 1 (SMOKE-S5c.md round-trip)

## Files to Create/Alter (tests only)

- `backend/src/repositories/writeFirewall.test.ts` — ALTER (new describe blocks; zero edits to existing blocks)
- `backend/src/repositories/patchSidecar.test.ts` — NEW (colocated; rename with host module if Phase 3 colocates the reader elsewhere)
- `backend/src/services/triageActions.test.ts` — ALTER (dispatch matrix + target table; evolve S5b-2 fixtures in place)
- `backend/src/routes/triage.test.ts` — ALTER (new envelopes, e2e, real-vault guard extension)
- `frontend/src/components/ConfirmApplyModal.test.tsx` — ALTER (one string expectation, in place)
- `docs/process/smoke-tests/SMOKE-S5c.md` — NEW (manual; owned by S5c-3 implementer, structure per SMOKE-S5b-2.md)
