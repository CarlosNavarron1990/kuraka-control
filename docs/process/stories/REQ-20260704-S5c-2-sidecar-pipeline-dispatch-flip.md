# REQ-20260704-S5c-2: Sidecar patch pipeline + `applyTriage` dispatch flip + route mapping

> Source: REQ-20260704-gold-content-apply §4 (sidecar decision — USER-APPROVED, do not
> re-open), §6 (dispatch), §7 (route), §8, §10, §13 (S5c-2).
> Phase 2.5 folded: this story co-emits the AC + test matrix.

## Description

As the control-plane operator, I want a confirmed framework apply to physically write
the reviewed gold patch bytes onto the vault `agents/<name>.md`, so that the framework
source-of-truth actually receives the approved change — while project-routed apply
stays transition-only (RL-6) and nothing changes in the HTTP payloads, the token
scope, or the modal flow.

This story: (a) adds the repository-layer sidecar reader
(`retro-triage/patches/<card-id>.<finding-id>.md`, app-read-only, raw bytes = the FULL
desired target-file content); (b) adds strict gold-target validation (OBS-1); (c) flips
the framework branch of `applyTriage` to gold-write-first ordering via S5c-1's
`writeFrameworkPatch`; (d) maps the new refusal codes in the route; (e) proves it all
against a disposable temp vault with an explicit real-vault-untouched assertion.

## Scope

### In Scope
- NEW repository-layer sidecar resolution + pure-bytes read.
- Strict gold-target validation (REQ §6.2).
- `applyTriage` framework-branch dispatch flip with gold-write-first ordering (REQ §6.3);
  invariant comment delta (REQ §6.1).
- New error-code constants in `@kuraka-control/contracts`; route error-envelope mapping.
- Service/route test matrix + e2e temp-vault apply + real-vault-untouched assertion.

### Out of Scope
- Any frontend change (S5c-3 owns the modal copy). Modal payload stays
  `{ finding_id, confirm_token }` — structurally CONFIRMED unchanged (G6).
- `rules/*.md`, `agents/contexts/**`, absolute or decorated targets — REFUSED with 400,
  and `rules/` support is a recorded follow-up (OBS-1), not this cut.
- `project_patch` class; project-routed apply stays transition-only (RL-6 backup-only).
- Base-hash staleness refusal — OUT in v1 (user-approved); RL-5 + human review of the
  sidecar suffice. If the architect adds an optional meta sidecar at the freeze
  (REQ §12(d)(i)), that is a Phase-3 amendment, not something to implement speculatively.
- Overrides warning (REQ §12(c) — recorded as S7 follow-up). Mount/fan-out (S7, RL-3).
- Any redesign of `confirmToken.ts` — FROZEN, reuse as-is (G5).
- Writing sidecars from the app — the app NEVER writes `retro-triage/patches/`
  (authored by the human/retro pipeline at triage time).

## Authorized file set (scope fidelity — rules/17 T9)

| File | Action |
|------|--------|
| `backend/src/repositories/patchSidecar.ts` | NEW (recommended name/location; the Phase-3 freeze may instead colocate it in an existing `backend/src/repositories/` module — it must stay in the repository layer, fs access never in the service, per `architecture.layers`) |
| `backend/src/repositories/patchSidecar.test.ts` | NEW (only if the reader is a new module; otherwise ALTER the colocated test of its host module) |
| `backend/src/services/triageActions.ts` | MODIFY |
| `backend/src/services/triageActions.test.ts` | ALTER |
| `backend/src/routes/triage.ts` | MODIFY (minimal — error mapping only) |
| `backend/src/routes/triage.test.ts` | ALTER (new envelope cases + e2e temp-vault apply) |
| `packages/contracts/src/index.ts` | MODIFY (new error constants only) |

Implementers may NOT touch any file outside this set without flagging it first.
In particular: `backend/src/repositories/writeFirewall.ts`, `backend/src/services/confirmToken.ts`,
`backend/src/domain/triage.ts`, `backend/src/repositories/triageReader.ts`, and all
frontend files are OFF-LIMITS in this story.

## Acceptance Criteria

### A. Sidecar reader (repository layer)

1. [ ] **[normative]** Sidecar path convention pinned verbatim (REQ §4, LL-011):
   `<vault>/retro-triage/patches/<card-id>.<finding-id>.md`, flat under `patches/`,
   where `<card-id>` is the triage doc id (the card's filename stem, i.e. the route
   `:id`) and `<finding-id>` is the finding's id cell.
   Example [illustrative]: card `2026-06-06-sie_v2`, finding `P2` →
   `retro-triage/patches/2026-06-06-sie_v2.P2.md`.
2. [ ] **[normative]** The read is a raw-bytes pass-through: `fs.readFile` and hand the
   bytes onward UNTOUCHED — no trim, no parse, no `matter`/`JSON`/`yaml` serializer,
   no newline or encoding normalization on the value that will be written (LL-013,
   REQ §10.3). The sidecar is app-READ-ONLY: no code path in this story writes under
   `retro-triage/patches/`.
3. [ ] **[normative]** Blank-detection mechanism (resolves the REQ's "blank payload"
   into one implementation): the payload is BLANK when it has zero bytes OR decodes to
   whitespace-only (`payloadText.trim().length === 0`). The trim exists ONLY for this
   check — the bytes passed to the write are never the trimmed value.
4. [ ] **[normative]** Missing sidecar file, unreadable sidecar (fs error), and blank
   payload each return a typed sentinel/result from the repository function (no throw
   of raw fs errors into the service) — the service maps all three to the same refusal
   (AC 9).

### B. Strict gold-target validation (service, REQ §6.2 / OBS-1)

5. [ ] **[normative]** A framework-routed apply validates the parsed `target_file`
   BEFORE the token branch: it must be EXACTLY the string `agents/` + `<basename>`
   where `<basename>` matches `WRITE_CLASSES["framework_patch"].filenameRegex` —
   reuse the exported constant from `../repositories/writeFirewall.js`, do NOT
   duplicate the regex literal (explicit-constant rule). Failure → 400
   `TRIAGE_ERROR_BAD_REQUEST` (same code as the frozen unrouted/null-target
   precedent), NO token minted, NO write.
6. [ ] **[normative]** Target-validation edge table:

   | Parsed `target_file` | Expected | Tag |
   |---|---|---|
   | `agents/backend-developer.md` | PASS (proceeds) | [normative] |
   | `` `rules/17-kuraka-token-optimizations.md` (Rule T6) `` — the LIVE decorated cell (OBS-1: `stripBackticks` does not strip it) | 400, no token minted | [normative] |
   | `rules/17-kuraka-token-optimizations.md` | 400 | [normative] |
   | `agents/contexts/foo.md` | 400 | [normative] |
   | `agents/Backend-Developer.md` (uppercase) | 400 | [normative] |
   | `/agents/foo.md` (absolute) | 400 | [normative] |
   | `agents/foo.md ` (trailing space — fails exact equality automatically) | 400 | [illustrative] |

### C. Dispatch flip (`applyTriage`, REQ §6)

7. [ ] **[normative]** Invariant delta: the header invariant (lines 14–15) and fn-doc
   invariant (lines 275–276) "NEVER writes to agents/ or calls writeFrameworkPatch"
   are REMOVED; the RL-6 invariant ("NO spawn/exec", never mounts) is KEPT verbatim.
   Verification grep: `grep -rE "spawn|execFile|exec\b|mount" backend/src/services/triageActions.ts` → 0 matches.
8. [ ] **[normative]** Guard placement: existing steps 1–7 stay in order (finding_id
   guard → read → parse/find → routing guard → null-target guard → RL-5 scan → token
   branch). The two NEW guards (strict target validation, sidecar resolve/read) run
   AFTER the RL-5 scan and BEFORE the token branch, so that:
   (i) a sibling conflict still answers 409 (existing S5b-2 envelopes byte-identical);
   (ii) neither a token mint (403 CONFIRM_REQUIRED) nor a verify ever happens for a
   malformed target or a missing/blank sidecar (REQ §4 "refusal BEFORE the token
   round-trip cost"). Exact step numbering is the architect's at the freeze; the two
   ordering properties (i)/(ii) are normative.
9. [ ] **[normative]** Missing/unreadable/blank sidecar → 400 with the NEW distinct
   code `TRIAGE_ERROR_PATCH_MISSING` (AC 13), no token minted, no token consumed,
   nothing written (neither `agents/` nor the card).
10. [ ] **[normative]** Framework branch ordering after `verifyConfirmToken(...) === "OK"`
    (REQ §6.3 — architect confirms at freeze, order itself is the recommendation the
    freeze starts from):
    1. **Gold write FIRST**: `writeFrameworkPatch(...)` with the sidecar bytes and the
       verified-token assertion. Failure → error response (500 envelope), card NOT
       transitioned, token NOT consumed (retryable).
    2. **Card transition second**: existing frozen `setFindingCell(raw, finding_id, 5, "applied")`
       + `writeTriageRecord` — unchanged mechanics; the card is marked applied only
       when the gold content is actually on disk.
    3. `markTokenUsed` (framework, post-success — existing step 9).
    4. Disk-truth re-read → 200 (existing step 10).
11. [ ] **[normative]** Single construction site for the verified-token assertion: the
    assertion passed to `writeFrameworkPatch` is constructed ONLY on the exact code
    path where `verifyConfirmToken(...) === "OK"`. Verification grep (code-reviewer,
    REQ §5): every construction site of the assertion in `backend/src` is inside that
    branch of `applyTriage` — 1 site total.
12. [ ] **[normative]** Project-routed apply is UNCHANGED: transition-only, no token,
    no sidecar read, no gold write, no `agents/` access (RL-6). Test asserts the temp
    vault's `agents/` contents are byte-identical before/after a project apply.

### D. Contracts + route mapping (REQ §7)

13. [ ] **[normative]** New constants in `packages/contracts/src/index.ts`, following
    the existing pattern (lines 235–255) — constants, never magic strings (frozen
    S5b-1 §8 convention):

    ```ts
    export const TRIAGE_ERROR_PATCH_MISSING = "PATCH_MISSING" as const;
    export const TRIAGE_ERROR_TOKEN_UNVERIFIED = "TOKEN_UNVERIFIED" as const;
    ```

    (Names per REQ §7/§8 recommendation. `RetroState` stays app-owned `z.enum`;
    external vault vocab stays `z.string()` — LL-008; NO schema change here.)
14. [ ] **[normative]** Route `POST /api/triage/:id/apply`: request schema
    `{ finding_id?, confirm_token? }` and the 200 `TriageActionResponse` (disk-truth
    doc) are byte-for-byte UNTOUCHED. Existing 403 CONFIRM_REQUIRED (mint payload
    `{id, finding_id, target_file, confirm_token, expires_at}`), 409 CONFLICT, 404,
    500 envelopes unchanged — existing route tests pass without envelope edits
    (fixtures may gain sidecar files, AC 16).
15. [ ] **[normative]** NEW route mappings only: service patch-missing refusal → HTTP
    400 with `TRIAGE_ERROR_PATCH_MISSING`; malformed gold target → HTTP 400 with
    `TRIAGE_ERROR_BAD_REQUEST`; `WriteFirewallError` code `TOKEN_UNVERIFIED` → HTTP
    403 with `TRIAGE_ERROR_TOKEN_UNVERIFIED` (defense-in-depth — should be
    unreachable via HTTP; the mapping exists so a future regression fails loudly, and
    the reachability claim is tested at unit level, not by contriving an HTTP repro).
    HTTP 400 for patch-missing is per REQ recommendation; §12(d)(iii) lets the
    architect substitute 409/422 at the freeze — if changed, only the status in this
    AC updates; the pre-token refusal ordering (AC 8/9) is invariant.

### E. Tests (matrix per REQ §8/§13; all against disposable temp vaults — `mkdtemp`, never `process.env.KURAKA_VAULT`)

16. [ ] **[normative]** Existing framework-apply happy-path fixtures are EVOLVED IN
    PLACE (no parallel `*_v2` test files): each temp-vault fixture that exercises a
    successful framework apply gains its `retro-triage/patches/<card>.<finding>.md`
    sidecar and a target agent file under `<temp-vault>/agents/`. Grep inventory of
    call sites to evolve: every `applyTriage`/apply-route test currently asserting a
    200 framework apply in `backend/src/services/triageActions.test.ts` and
    `backend/src/routes/triage.test.ts` (the S5b-2 suites) — inventory them with
    `grep -n "applyTriage\|/apply" backend/src/services/triageActions.test.ts backend/src/routes/triage.test.ts`
    before editing.
17. [ ] **[normative]** Service dispatch matrix (in `triageActions.test.ts`):
    - project apply → card transition only; `agents/` byte-identical (AC 12).
    - framework apply w/o token → 403-class ConfirmRequired; NOTHING written
      (no gold, no card change).
    - framework apply + valid token → sidecar bytes on the temp-vault target
      (Buffer equality), finding cell `applied`, frontmatter `date` and every
      untouched card line byte-preserved (LL-013).
    - sidecar missing → PATCH_MISSING refusal pre-token (no mint occurred).
    - sidecar blank (zero-byte AND whitespace-only variants) → PATCH_MISSING [normative].
    - decorated target (the OBS-1 live cell, verbatim) → BAD_REQUEST [normative].
    - `rules/...` target → BAD_REQUEST [normative].
    - gold-write failure (inject fs failure) → error result, card NOT transitioned,
      token NOT consumed; retry with the SAME token succeeds (crash-window recovery:
      idempotent full-content rewrite of identical bytes, then transition completes) → 200.
    - RL-5 sibling conflict → 409 result unchanged.
18. [ ] **[normative]** Route tests (`triage.test.ts`): new 400 PATCH_MISSING envelope
    (distinct code asserted); 400 BAD_REQUEST for malformed target; e2e temp-vault
    apply — full HTTP flow: POST w/o token → 403 mint → re-POST
    `{ finding_id, confirm_token }` → 200; gold bytes present on the temp vault;
    plus the **explicit real-vault-untouched assertion** following the existing
    Phase 6.8 precedent already in `backend/src/routes/triage.test.ts` (~line 700:
    read `process.env["KURAKA_VAULT"]` as a read-only reference, compare
    before/after) — extend that same mechanism to cover `agents/*.md`.
19. [ ] All imports appear at module top — no `import` statements inside functions,
    test methods, or class bodies.
20. [ ] **[normative]** Green = `make check` (lint + typecheck + test — LL-014).

### F. Left untouched (explicit)

21. [ ] **[normative]** `backend/src/services/confirmToken.ts` — zero diff (FROZEN,
    live-attack-validated; token scope stays `{ id, finding_id, target_file }`).
22. [ ] **[normative]** `backend/src/domain/triage.ts` (card parser, 6 positional
    columns, `stripBackticks`) — zero diff.
23. [ ] **[normative]** `writeTriageRecord` call surface in the card-transition step —
    unchanged arguments/mechanics; `backend/src/repositories/triageReader.ts`
    (`listTriageDocs` readdir `e.isFile()` filter already ignores the `patches/`
    subdir — verified, REQ §3) — zero diff.

## Schema Changes

N/A — no database. Store paths touched (from REQ §3):

| Store path (vault) | Action | Writer |
|---|---|---|
| `agents/<name>.md` | WRITE (new — via S5c-1 primitive) | `writeFrameworkPatch` ONLY |
| `retro-triage/<card>.md` | WRITE (existing) | `writeTriageRecord` (frozen path) |
| `retro-triage/patches/<card>.<finding>.md` | READ only (new) | — app never writes sidecars |

## API Contract

### POST /api/triage/:id/apply — MODIFY (semantics + error envelope only)

**Request (UNCHANGED):**
```json
{ "finding_id": "P2", "confirm_token": "..." }
```

**Response 200 (UNCHANGED):** `TriageActionResponse` (disk-truth doc).

**NEW error cases (envelope shape = existing error envelope):**
```json
{ "error": "PATCH_MISSING", "message": "..." }
```
→ 400, sidecar missing/unreadable/blank.
```json
{ "error": "BAD_REQUEST", "message": "..." }
```
→ 400, target not exactly `agents/<basename>.md` (basename per `framework_patch` regex).
```json
{ "error": "TOKEN_UNVERIFIED", "message": "..." }
```
→ 403, firewall defense-in-depth refusal (unreachable via HTTP by construction).

403 CONFIRM_REQUIRED / 409 CONFLICT / 404 / 500: UNCHANGED.

## Files to Create/Modify

See "Authorized file set" above (same table — single source).

## Dependencies
- Depends on: REQ-20260704-S5c-1 (`writeFrameworkPatch` + `TOKEN_UNVERIFIED` must exist).
- Blocks: REQ-20260704-S5c-3.

## Technical Notes
- Import-path hints (verified against the existing colocated tests): service tests
  import `{ applyTriage } from "./triageActions.js"`, firewall symbols from
  `"../repositories/writeFirewall.js"`, contracts from `"@kuraka-control/contracts"`
  (ESM `.js` suffixes — match `triageActions.test.ts` lines 23–31).
- REQ §10.3 is satisfied structurally: NO parser/serializer ever touches the payload
  (read bytes → write bytes). The architect's empirical LL-013 check at the freeze is
  `readBack === sidecarBytes` on a real agent-file-shaped payload in a temp vault.
- Crash window between gold write and card transition is accepted by design (REQ §6.3):
  re-apply is idempotent (identical bytes) and completes the transition. Do not add
  compensating rollback logic.
- The orchestrator live-verifies the gold write against a DISPOSABLE temp vault after
  Phase 4 (binding, REQ §10.7) — keep a trivially runnable path for that (the e2e test
  doubles as the recipe).
